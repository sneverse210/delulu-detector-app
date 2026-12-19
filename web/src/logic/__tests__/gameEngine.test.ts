import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../../config/gameConfig';
import { FALLBACK_ROASTS, getFallbackRoast } from '../fallbackRoasts';
import {
  applySignResult,
  canLockResult,
  clampScore,
  createInitialGameState,
  getBestRoast,
  getTitleForScore,
  lockGameResult,
  normalizeSignPoints,
  validateSignInput,
} from '../gameEngine';

describe('validateSignInput', () => {
  it('rejects empty and whitespace-only strings', () => {
    expect(validateSignInput('').ok).toBe(false);
    expect(validateSignInput('    ').ok).toBe(false);
  });

  it('trims valid strings up to maxSignLength', () => {
    const valid = validateSignInput('  They liked my story  ');
    expect(valid).toEqual({ ok: true, value: 'They liked my story' });

    const exactMax = 'a'.repeat(GAME_CONFIG.maxSignLength);
    expect(validateSignInput(exactMax)).toEqual({ ok: true, value: exactMax });
  });

  it('rejects strings over maxSignLength after trimming', () => {
    const tooLong = 'a'.repeat(GAME_CONFIG.maxSignLength + 1);
    expect(validateSignInput(tooLong).ok).toBe(false);
  });
});

describe('scoring and clamping', () => {
  it('clamps total score between 0 and 100', () => {
    expect(clampScore(-10)).toBe(0);
    expect(clampScore(0)).toBe(0);
    expect(clampScore(55)).toBe(55);
    expect(clampScore(125)).toBe(100);
    expect(clampScore(Number.NaN)).toBe(0);
  });

  it('normalizes sign points while preserving 0 for safety replies', () => {
    expect(normalizeSignPoints(0)).toBe(0);
    expect(normalizeSignPoints(1)).toBe(GAME_CONFIG.minSignPoints);
    expect(normalizeSignPoints(14)).toBe(14);
    expect(normalizeSignPoints(99)).toBe(GAME_CONFIG.maxSignPoints);
  });

  it('maps score boundaries to the expected titles', () => {
    expect(getTitleForScore(0)).toBe('Suspiciously Sane');
    expect(getTitleForScore(20)).toBe('Suspiciously Sane');
    expect(getTitleForScore(21)).toBe('Mildly Hopeful');
    expect(getTitleForScore(40)).toBe('Mildly Hopeful');
    expect(getTitleForScore(41)).toBe('Delulu Intern');
    expect(getTitleForScore(60)).toBe('Delulu Intern');
    expect(getTitleForScore(61)).toBe('Senior Delulu Engineer');
    expect(getTitleForScore(80)).toBe('Senior Delulu Engineer');
    expect(getTitleForScore(81)).toBe('Chief Delusion Officer');
    expect(getTitleForScore(99)).toBe('Chief Delusion Officer');
    expect(getTitleForScore(100)).toBe('404: Reality Not Found');
  });
});

describe('game loop state transitions', () => {
  it('ends after 5 signs if score stays below 100', () => {
    let state = createInitialGameState();
    expect(canLockResult(state)).toBe(false);

    for (let i = 1; i <= GAME_CONFIG.maxSigns; i += 1) {
      state = applySignResult(
        state,
        `Sign ${i}`,
        { points: 10, roast: `Roast ${i}`, source: 'fallback' },
        `id-${i}`,
        { rng: () => 0.99 },
      );
      if (i < GAME_CONFIG.maxSigns) {
        expect(state.status).toBe('playing');
        expect(canLockResult(state)).toBe(true);
      }
    }

    expect(state.entries).toHaveLength(5);
    expect(state.score).toBe(50);
    expect(state.status).toBe('finished');
    expect(state.endReason).toBe('max_signs');
  });

  it('ends immediately when score reaches 100', () => {
    let state = createInitialGameState();
    for (let i = 1; i <= 4; i += 1) {
      state = applySignResult(
        state,
        `Big sign ${i}`,
        { points: 25, roast: `Roast ${i}`, source: 'ai' },
        `id-${i}`,
        { rng: () => 0.99 },
      );
    }

    expect(state.entries).toHaveLength(4);
    expect(state.score).toBe(100);
    expect(state.status).toBe('finished');
    expect(state.endReason).toBe('max_score');
  });

  it('allows locking result after at least 1 sign', () => {
    let state = createInitialGameState();
    expect(lockGameResult(state).status).toBe('playing');

    state = applySignResult(
      state,
      'They blinked',
      { points: 15, roast: 'Dry eyes are not flirting.', source: 'fallback' },
      'id-1',
    );
    const locked = lockGameResult(state);
    expect(locked.status).toBe('finished');
    expect(locked.endReason).toBe('locked');
  });

  it('handles points: 0 safety replies without altering score or best roast', () => {
    let state = createInitialGameState();
    state = applySignResult(
      state,
      'They smiled',
      { points: 12, roast: 'Smiles are free.', source: 'ai' },
      'id-1',
      { rng: () => 0.99 },
    );
    state = applySignResult(
      state,
      'Distressing input',
      { points: 0, roast: 'Please talk to someone you trust.', source: 'ai' },
      'id-2',
      { rng: () => 0.99 },
    );

    expect(state.score).toBe(12);
    expect(state.entries[1]?.isSafetyReply).toBe(true);
    expect(getBestRoast(state.entries)?.id).toBe('id-1');
  });

  it('selects the highest-scoring roast as best roast', () => {
    let state = createInitialGameState();
    state = applySignResult(
      state,
      'Sign A',
      { points: 8, roast: 'Low roast', source: 'fallback' },
      'id-1',
      { rng: () => 0.99 },
    );
    state = applySignResult(
      state,
      'Sign B',
      { points: 24, roast: 'Peak roast', source: 'ai' },
      'id-2',
      { rng: () => 0.99 },
    );
    state = applySignResult(
      state,
      'Sign C',
      { points: 15, roast: 'Mid roast', source: 'fallback' },
      'id-3',
      { rng: () => 0.99 },
    );

    expect(getBestRoast(state.entries)?.roast).toBe('Peak roast');
  });
});

describe('fallback roasts', () => {
  it('provides at least 25 fallback roasts within valid point bounds', () => {
    expect(FALLBACK_ROASTS.length).toBeGreaterThanOrEqual(25);

    const lowSample = getFallbackRoast(() => 0);
    expect(lowSample.source).toBe('fallback');
    expect(lowSample.points).toBe(GAME_CONFIG.minSignPoints);
    expect(lowSample.roast.length).toBeGreaterThan(0);

    const highSample = getFallbackRoast(() => 0.9999);
    expect(highSample.source).toBe('fallback');
    expect(highSample.points).toBe(GAME_CONFIG.maxSignPoints);
    expect(highSample.roast.length).toBeGreaterThan(0);
  });
});
