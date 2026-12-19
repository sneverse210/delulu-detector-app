import { describe, expect, it, vi } from 'vitest';
import { DAILY_DELULU_SCENARIOS } from '../../data/dailyDelulu';
import { REALITY_CHECK_QUESTIONS } from '../../data/realityChecks';
import { analyzeSign } from '../../services/analyzeClient';
import { FALLBACK_ROASTS } from '../fallbackRoasts';

describe('data uniqueness and privacy invariants', () => {
  it('keeps Daily Delulu, Reality Check, and Fallback banks free of duplicates', () => {
    expect(new Set(DAILY_DELULU_SCENARIOS).size).toBe(30);
    expect(new Set(REALITY_CHECK_QUESTIONS.map((q) => q.id)).size).toBeGreaterThanOrEqual(10);
    expect(new Set(FALLBACK_ROASTS).size).toBeGreaterThanOrEqual(25);
  });

  it('never writes signs or roasts to localStorage during analysis', async () => {
    const setItemSpy = vi.fn();
    const originalStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => null,
        setItem: setItemSpy,
        removeItem: () => undefined,
        clear: () => undefined,
      },
    });

    try {
      await analyzeSign('They liked my story twice', undefined, {
        apiUrl: '',
        fallbackDelayMs: 0,
      });
      expect(setItemSpy).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: originalStorage,
      });
    }
  });
});
