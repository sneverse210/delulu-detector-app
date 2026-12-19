type WebAudioWindow = Window & {
  readonly webkitAudioContext?: typeof AudioContext;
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

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
  }

  public unlock(): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Ignore autoplay resume rejection if browser blocks it.
      });
    }
  }

  public playBlip(): void {
    this.playSequence([
      { freq: 520, startOffsetSec: 0, durationSec: 0.055, type: 'square', gain: 0.04 },
    ]);
  }

  public playMeterClimb(): void {
    this.playSequence([
      { freq: 440, startOffsetSec: 0, durationSec: 0.08, type: 'triangle', gain: 0.06 },
      { freq: 620, startOffsetSec: 0.085, durationSec: 0.1, type: 'triangle', gain: 0.06 },
    ]);
  }

  public playRealityCheck(): void {
    this.playSequence([
      { freq: 480, startOffsetSec: 0, durationSec: 0.08, type: 'triangle', gain: 0.05 },
      { freq: 340, startOffsetSec: 0.09, durationSec: 0.12, type: 'triangle', gain: 0.05 },
    ]);
  }

  public playBadgeJingle(): void {
    this.playSequence([
      { freq: 660, startOffsetSec: 0, durationSec: 0.07, type: 'square', gain: 0.035 },
      { freq: 880, startOffsetSec: 0.075, durationSec: 0.07, type: 'square', gain: 0.035 },
      { freq: 1175, startOffsetSec: 0.15, durationSec: 0.13, type: 'square', gain: 0.04 },
    ]);
  }

  public playResultFanfare(): void {
    this.playSequence([
      { freq: 523.25, startOffsetSec: 0, durationSec: 0.09, type: 'square', gain: 0.035 },
      { freq: 659.25, startOffsetSec: 0.1, durationSec: 0.09, type: 'square', gain: 0.035 },
      { freq: 783.99, startOffsetSec: 0.2, durationSec: 0.09, type: 'square', gain: 0.035 },
      { freq: 1046.5, startOffsetSec: 0.3, durationSec: 0.22, type: 'triangle', gain: 0.06 },
    ]);
  }

  public playMaxDeluluSiren(): void {
    this.playSequence([
      { freq: 620, startOffsetSec: 0, durationSec: 0.14, type: 'triangle', gain: 0.045 },
      { freq: 460, startOffsetSec: 0.15, durationSec: 0.14, type: 'triangle', gain: 0.045 },
      { freq: 620, startOffsetSec: 0.3, durationSec: 0.14, type: 'triangle', gain: 0.045 },
      { freq: 460, startOffsetSec: 0.45, durationSec: 0.18, type: 'triangle', gain: 0.045 },
    ]);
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
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Ignore resume failure when audio is locked.
      });
    }

    const baseTime = ctx.currentTime + 0.01;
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
