import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../../config/gameConfig';
import {
  DAILY_DELULU_SCENARIOS,
  getDailyDelulu,
  getDailyDeluluIndex,
} from '../../data/dailyDelulu';
import { evaluateSignBadges, isLateNightPlay } from '../badges';
import {
  applySignResult,
  createInitialGameState,
  getReactionTypeForPoints,
  validateSignInput,
} from '../gameEngine';
import { rollRareEvent } from '../rareEvents';

describe('Daily Delulu', () => {
  it('has 30 valid hardcoded scenarios picked deterministically by date', () => {
    expect(DAILY_DELULU_SCENARIOS).toHaveLength(GAME_CONFIG.dailyScenarioCount);

    for (const scenario of DAILY_DELULU_SCENARIOS) {
      expect(validateSignInput(scenario).ok).toBe(true);
    }

    const dayA = new Date(2026, 5, 10);
    const dayB = new Date(2026, 5, 11);
    const dayThirtyLater = new Date(2026, 6, 10);

    expect(getDailyDelulu(dayA)).toBe(getDailyDelulu(new Date(2026, 5, 10, 23, 59)));
    expect(getDailyDeluluIndex(dayB)).toBe((getDailyDeluluIndex(dayA) + 1) % 30);
    expect(getDailyDeluluIndex(dayThirtyLater)).toBe(getDailyDeluluIndex(dayA));
  });
});

describe('Reaction emoji classification', () => {
  it('maps low non-delulu scores to love, high scores to laugh, and skips 0 safety replies', () => {
    expect(getReactionTypeForPoints(0)).toBeNull();
    expect(getReactionTypeForPoints(3)).toBe('love');
    expect(getReactionTypeForPoints(5)).toBe('love');
    expect(getReactionTypeForPoints(6)).toBeNull();
    expect(getReactionTypeForPoints(19)).toBeNull();
    expect(getReactionTypeForPoints(20)).toBe('laugh');
    expect(getReactionTypeForPoints(25)).toBe('laugh');
  });
});

describe('Rare events', () => {
  it('triggers only on 1-in-15 roll and skips points: 0 safety replies', () => {
    expect(rollRareEvent(14, () => 0.5)).toBeNull();
    expect(rollRareEvent(0, () => 0)).toBeNull();

    const triggered = rollRareEvent(14, () => 0);
    expect(triggered).not.toBeNull();
    expect(triggered?.finalPoints).toBe(28);
  });

  it('applies rare event points in gameEngine and clamps total to 100', () => {
    let state = createInitialGameState();
    state = applySignResult(
      state,
      'We made eye contact',
      { points: 25, roast: 'Calm down.', source: 'ai' },
      's1',
      { rng: () => 0, now: new Date(2026, 5, 1, 14, 0) },
    );

    expect(state.entries[0]?.rareEvent).not.toBeNull();
    expect(state.entries[0]?.points).toBe(50);
    expect(state.score).toBe(50);
  });
});

describe('Badges', () => {
  it('awards 3 AM Analyst only between midnight and 4 AM', () => {
    expect(isLateNightPlay(new Date(2026, 5, 1, 0, 0))).toBe(true);
    expect(isLateNightPlay(new Date(2026, 5, 1, 3, 59))).toBe(true);
    expect(isLateNightPlay(new Date(2026, 5, 1, 4, 0))).toBe(false);
    expect(isLateNightPlay(new Date(2026, 5, 1, 23, 59))).toBe(false);
  });

  it('awards Emoji Decoder, Spotify Detective, and Story Watcher accurately', () => {
    const dayTime = new Date(2026, 5, 1, 15, 0);

    expect(evaluateSignBadges('They sent a 👀 after my text', dayTime).map((b) => b.id)).toEqual([
      'emoji-decoder',
    ]);
    expect(evaluateSignBadges('They used my favorite emoji', dayTime).map((b) => b.id)).toEqual([
      'emoji-decoder',
    ]);
    expect(evaluateSignBadges('They added a song to a playlist', dayTime).map((b) => b.id)).toEqual(
      ['spotify-detective'],
    );
    expect(
      evaluateSignBadges('They checked my story views twice', dayTime).map((b) => b.id),
    ).toEqual(['story-watcher']);
  });

  it('does not award badges on points: 0 safety replies and deduplicates earned badges', () => {
    const lateNight = new Date(2026, 5, 1, 2, 30);
    let state = createInitialGameState();

    state = applySignResult(
      state,
      'Distressing story mention',
      { points: 0, roast: 'Please talk to someone you trust.', source: 'ai' },
      's1',
      { rng: () => 0, now: lateNight },
    );
    expect(state.badges).toHaveLength(0);

    state = applySignResult(
      state,
      'They liked my story',
      { points: 10, roast: 'They tap fast.', source: 'ai' },
      's2',
      { rng: () => 0.99, now: lateNight },
    );
    state = applySignResult(
      state,
      'They viewed my story again',
      { points: 12, roast: 'Still just tapping.', source: 'ai' },
      's3',
      { rng: () => 0.99, now: lateNight },
    );

    expect(state.badges.map((b) => b.id)).toEqual(['3am-analyst', 'story-watcher']);
  });
});
