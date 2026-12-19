import { afterEach, describe, expect, it, vi } from 'vitest';
import { soundEngine } from '../../audio/soundEngine';

interface Deferred {
  readonly promise: Promise<void>;
  readonly resolve: () => void;
}

function createDeferred(): Deferred {
  let resolveFn: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    resolveFn = resolve;
  });
  return { promise, resolve: resolveFn };
}

describe('soundEngine', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    soundEngine.resetForTests();
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: originalWindow,
    });
  });

  it('handles mute state and missing AudioContext cleanly without throwing', () => {
    soundEngine.setMuted(true);
    expect(() => {
      soundEngine.unlock();
      soundEngine.playBlip();
      soundEngine.playMeterClimb();
      soundEngine.playBadgeJingle();
      soundEngine.playResultFanfare();
      soundEngine.playMaxDeluluSiren();
    }).not.toThrow();

    soundEngine.setMuted(false);
    expect(() => {
      soundEngine.unlock();
      soundEngine.playBlip();
    }).not.toThrow();
  });

  it('plays silent unlock buffer and waits for suspended AudioContext resume before scheduling notes', async () => {
    const oscStart = vi.fn();
    const oscStop = vi.fn();
    const bufferStart = vi.fn();
    const resumeDeferred = createDeferred();

    const mockContext = {
      state: 'suspended' as AudioContextState,
      currentTime: 0,
      destination: {},
      resume: vi.fn(() => resumeDeferred.promise),
      createBuffer: vi.fn(() => ({})),
      createBufferSource: vi.fn(() => ({
        buffer: null,
        connect: vi.fn(),
        start: bufferStart,
      })),
      createOscillator: vi.fn(() => ({
        type: 'square',
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: oscStart,
        stop: oscStop,
      })),
      createGain: vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      })),
    };

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        AudioContext: function MockAudioContext() {
          return mockContext;
        },
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });

    soundEngine.unlock();
    expect(bufferStart).toHaveBeenCalledWith(0);

    soundEngine.playBlip();
    expect(oscStart).not.toHaveBeenCalled();

    mockContext.state = 'running';
    mockContext.currentTime = 1.5;
    resumeDeferred.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(oscStart).toHaveBeenCalledTimes(1);
    expect(oscStart.mock.calls[0]?.[0]).toBeGreaterThan(1.5);
  });

  it('does not schedule pending notes if muted before resume resolves', async () => {
    const oscStart = vi.fn();
    const resumeDeferred = createDeferred();

    const mockContext = {
      state: 'suspended' as AudioContextState,
      currentTime: 0,
      destination: {},
      resume: vi.fn(() => resumeDeferred.promise),
      createBuffer: vi.fn(() => ({})),
      createBufferSource: vi.fn(() => ({
        buffer: null,
        connect: vi.fn(),
        start: vi.fn(),
      })),
      createOscillator: vi.fn(() => ({
        type: 'square',
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: oscStart,
        stop: vi.fn(),
      })),
      createGain: vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      })),
    };

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        AudioContext: function MockAudioContext() {
          return mockContext;
        },
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });

    soundEngine.playMeterClimb();
    soundEngine.setMuted(true);
    mockContext.state = 'running';
    resumeDeferred.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(oscStart).not.toHaveBeenCalled();
  });
});
