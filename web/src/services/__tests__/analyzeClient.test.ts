import { describe, expect, it, vi } from 'vitest';
import { analyzeSign } from '../analyzeClient';

describe('analyzeSign client', () => {
  it('returns fallback roast when VITE_API_URL is unset', async () => {
    const result = await analyzeSign('They blinked twice', undefined, {
      apiUrl: '',
      fallbackDelayMs: 0,
    });

    expect(result.source).toBe('fallback');
    expect(result.points).toBeGreaterThanOrEqual(3);
    expect(result.points).toBeLessThanOrEqual(25);
    expect(result.roast.length).toBeGreaterThan(0);
  });

  it('returns AI response when Worker responds with valid payload', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          points: 4,
          roast: 'Okay wait, he literally said I love you — enjoy it!',
          source: 'ai',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    const result = await analyzeSign('He said I love you', undefined, {
      apiUrl: 'https://worker.example.com',
      fetchImpl: mockFetch,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0]?.[0]).toBe('https://worker.example.com/api/analyze');
    expect(result).toEqual({
      points: 4,
      roast: 'Okay wait, he literally said I love you — enjoy it!',
      source: 'ai',
    });
  });

  it('preserves points: 0 safety response from Worker', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          points: 0,
          roast: 'Please talk to someone you trust.',
          source: 'ai',
        }),
        { status: 200 },
      ),
    );

    const result = await analyzeSign('Distressing input', undefined, {
      apiUrl: 'https://worker.example.com',
      fetchImpl: mockFetch,
    });

    expect(result).toEqual({
      points: 0,
      roast: 'Please talk to someone you trust.',
      source: 'ai',
    });
  });

  it('falls back when Worker returns 429 or invalid payload', async () => {
    const rateLimitedFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ error: 'Too many requests' }), { status: 429 }),
      );

    const rateLimitedResult = await analyzeSign('They waved', undefined, {
      apiUrl: 'https://worker.example.com',
      fetchImpl: rateLimitedFetch,
    });
    expect(rateLimitedResult.source).toBe('fallback');

    const badPayloadFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify({ points: 99, roast: 'bad', source: 'ai' }), { status: 200 }),
      );

    const badPayloadResult = await analyzeSign('They waved', undefined, {
      apiUrl: 'https://worker.example.com',
      fetchImpl: badPayloadFetch,
    });
    expect(badPayloadResult.source).toBe('fallback');
  });

  it('falls back when Worker request times out', async () => {
    const slowFetch = vi.fn<typeof fetch>().mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );

    const result = await analyzeSign('They smiled', undefined, {
      apiUrl: 'https://worker.example.com',
      fetchImpl: slowFetch,
      timeoutMs: 15,
    });

    expect(result.source).toBe('fallback');
  });
});
