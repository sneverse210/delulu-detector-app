import { describe, expect, it } from 'vitest';
import { soundEngine } from '../../audio/soundEngine';

describe('soundEngine', () => {
  it('handles mute state and missing AudioContext cleanly without throwing', () => {
    soundEngine.setMuted(true);
    expect(() => {
      soundEngine.unlock();
      soundEngine.playBlip();
      soundEngine.playMeterClimb();
      soundEngine.playRealityCheck();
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
});
