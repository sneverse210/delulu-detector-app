type WebAudioWindow = Window & {
  readonly webkitAudioContext?: typeof AudioContext;
};

type NavigatorWithAudioSession = Navigator & {
  audioSession?: {
    type: string;
  };
};

interface NoteStep {
  readonly freq: number;
  readonly startOffsetSec: number;
  readonly durationSec: number;
  readonly type: OscillatorType;
  readonly gain: number;
}

class PixelSoundEngine {
  private context: AudioContext | null = null;
  private muted = false;
  private gestureBound = false;

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
  }

  public bindGestureUnlock(): () => void {
    if (typeof window === 'undefined' || this.gestureBound) {
      return () => undefined;
    }
    this.gestureBound = true;

    const onGesture = (): void => {
      if (!this.muted) {
        this.unlock();
      }
    };

    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('touchstart', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('touchstart', onGesture);
      window.removeEventListener('keydown', onGesture);
      this.gestureBound = false;
    };
  }

  public unlock(): void {
    if (this.muted) {
      return;
    }

    this.configureMobileAudioSession();
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {
        // Ignore resume failure if browser still blocks playback.
      });
    }

    // iOS Safari requires a node played synchronously inside a user gesture to unlock output.
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore silent buffer unlock errors.
    }
  }

  public playBlip(): void {
    this.playSequence([
      { freq: 520, startOffsetSec: 0, durationSec: 0.055, type: 'square', gain: 0.05 },
    ]);
  }

  public playMeterClimb(): void {
    this.playSequence([
      { freq: 440, startOffsetSec: 0, durationSec: 0.08, type: 'triangle', gain: 0.08 },
      { freq: 620, startOffsetSec: 0.085, durationSec: 0.1, type: 'triangle', gain: 0.08 },
    ]);
  }

  public playBadgeJingle(): void {
    this.playSequence([
      { freq: 660, startOffsetSec: 0, durationSec: 0.07, type: 'square', gain: 0.04 },
      { freq: 880, startOffsetSec: 0.075, durationSec: 0.07, type: 'square', gain: 0.04 },
      { freq: 1175, startOffsetSec: 0.15, durationSec: 0.13, type: 'square', gain: 0.05 },
    ]);
  }

  public playResultFanfare(): void {
    this.playSequence([
      { freq: 523.25, startOffsetSec: 0, durationSec: 0.09, type: 'square', gain: 0.04 },
      { freq: 659.25, startOffsetSec: 0.1, durationSec: 0.09, type: 'square', gain: 0.04 },
      { freq: 783.99, startOffsetSec: 0.2, durationSec: 0.09, type: 'square', gain: 0.04 },
      { freq: 1046.5, startOffsetSec: 0.3, durationSec: 0.22, type: 'triangle', gain: 0.08 },
    ]);
  }

  public playMaxDeluluSiren(): void {
    this.playSequence([
      { freq: 620, startOffsetSec: 0, durationSec: 0.14, type: 'triangle', gain: 0.06 },
      { freq: 460, startOffsetSec: 0.15, durationSec: 0.14, type: 'triangle', gain: 0.06 },
      { freq: 620, startOffsetSec: 0.3, durationSec: 0.14, type: 'triangle', gain: 0.06 },
      { freq: 460, startOffsetSec: 0.45, durationSec: 0.18, type: 'triangle', gain: 0.06 },
    ]);
  }

  public resetForTests(): void {
    this.context = null;
    this.muted = false;
    this.gestureBound = false;
  }

  private configureMobileAudioSession(): void {
    if (typeof navigator === 'undefined') {
      return;
    }
    try {
      const nav = navigator as NavigatorWithAudioSession;
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Ignore unsupported audioSession APIs.
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (this.context) {
      return this.context;
    }
    const win = window as WebAudioWindow;
    const AudioCtx = window.AudioContext ?? win.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    try {
      this.context = new AudioCtx();
      return this.context;
    } catch {
      return null;
    }
  }

  private playSequence(notes: readonly NoteStep[]): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    if (ctx.state === 'running') {
      this.scheduleNotes(ctx, notes);
      return;
    }

    // Wait for resume() before reading ctx.currentTime so notes are not scheduled at frozen t=0.
    void ctx
      .resume()
      .then(() => {
        if (!this.muted && ctx.state === 'running') {
          this.scheduleNotes(ctx, notes);
        }
      })
      .catch(() => {
        // Ignore resume failure when autoplay is blocked.
      });
  }

  private scheduleNotes(ctx: AudioContext, notes: readonly NoteStep[]): void {
    const baseTime = ctx.currentTime + 0.015;
    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, baseTime + note.startOffsetSec);

      const start = baseTime + note.startOffsetSec;
      const end = start + note.durationSec;

      gainNode.gain.setValueAtTime(0.0001, start);
      gainNode.gain.linearRampToValueAtTime(note.gain, start + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(start);
      osc.stop(end + 0.02);
    }
  }
}

export const soundEngine = new PixelSoundEngine();
