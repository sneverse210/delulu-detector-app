import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../../config/gameConfig';
import {
  DAILY_DELULU_SCENARIOS,
  getDailyDelulu,
  getDailyDeluluIndex,
} from '../../data/dailyDelulu';
import { pickRealityCheckQuestion, REALITY_CHECK_QUESTIONS } from '../../data/realityChecks';
import { evaluateSignBadges, isLateNightPlay } from '../badges';
import {
  applyRealityCheckResult,
  applySignResult,
  canUseRealityCheck,
  createInitialGameState,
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

describe('Reality Check', () => {
  it('provides at least 10 questions and avoids repeats while available', () => {
    expect(REALITY_CHECK_QUESTIONS.length).toBeGreaterThanOrEqual(10);
    const first = REALITY_CHECK_QUESTIONS[0];
    expect(first).toBeDefined();
    if (!first) {
      return;
    }

    const next = pickRealityCheckQuestion([first.id], () => 0);
    expect(next.id).not.toBe(first.id);
  });

  it('applies -10 for grounded and +8 for dodging, capped at 2 per game', () => {
    const questionA = REALITY_CHECK_QUESTIONS[0];
    const questionB = REALITY_CHECK_QUESTIONS[1];
    const questionC = REALITY_CHECK_QUESTIONS[2];
    if (!questionA || !questionB || !questionC) {
      throw new Error('Missing Reality Check fixtures');
    }

    let state = createInitialGameState();
    state = applySignResult(
      state,
      'They smiled',
      { points: 15, roast: 'Just a smile.', source: 'ai' },
      's1',
      { rng: () => 0.99, now: new Date(2026, 5, 1, 14, 0) },
    );
    expect(canUseRealityCheck(state)).toBe(true);

    state = applyRealityCheckResult(state, questionA, 'grounded', 'rc1');
    expect(state.score).toBe(5);
    expect(state.realityChecksUsed).toBe(1);

    state = applyRealityCheckResult(state, questionB, 'dodging', 'rc2');
    expect(state.score).toBe(13);
    expect(state.realityChecksUsed).toBe(2);
    expect(canUseRealityCheck(state)).toBe(false);

    const ignored = applyRealityCheckResult(state, questionC, 'dodging', 'rc3');
    expect(ignored).toBe(state);
  });

  it('clamps grounded answers at 0 and ends game if dodging pushes score to 100', () => {
    const question = REALITY_CHECK_QUESTIONS[0];
    if (!question) {
      throw new Error('Missing Reality Check fixture');
    }

    let lowState = createInitialGameState();
    lowState = applyRealityCheckResult(lowState, question, 'grounded', 'rc1');
    expect(lowState.score).toBe(0);

    let highState = createInitialGameState();
    for (let i = 1; i <= 4; i += 1) {
      highState = applySignResult(
        highState,
        `Sign ${i}`,
        { points: 24, roast: 'Big reach', source: 'ai' },
        `s${i}`,
        { rng: () => 0.99, now: new Date(2026, 5, 1, 14, 0) },
      );
    }
    expect(highState.score).toBe(96);

    const finished = applyRealityCheckResult(highState, question, 'dodging', 'rc2');
    expect(finished.score).toBe(100);
    expect(finished.status).toBe('finished');
    expect(finished.endReason).toBe('max_score');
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
