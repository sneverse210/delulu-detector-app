import { describe, expect, it, vi } from 'vitest';
import { handleAnalyzeRequest, type AnalyzeDependencies } from '../analyzeHandler';
import type { FetchLike } from '../geminiClient';
import { validateAnalyzeRequestText, validateGeminiReplyText } from '../validation';

function makeRequest(options: {
  method?: string;
  url?: string;
  origin?: string | null;
  contentType?: string | null;
  body?: string;
}): Request {
  const headers = new Headers();
  if (options.origin !== null) {
    headers.set('Origin', options.origin ?? 'https://friend.github.io');
  }
  if (options.contentType !== null) {
    headers.set('Content-Type', options.contentType ?? 'application/json');
  }

  return new Request(options.url ?? 'https://worker.example.com/api/analyze', {
    method: options.method ?? 'POST',
    headers,
    body: options.method === 'GET' || options.method === 'OPTIONS' ? undefined : options.body,
  });
}

function makeDeps(overrides: Partial<AnalyzeDependencies> = {}): AnalyzeDependencies {
  const defaultFetch: FetchLike = async () =>
    new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    points: 14,
                    roast: 'Remembering your coffee order is nice, not a wedding.',
                  }),
                },
              ],
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );

  return {
    apiKey: 'test-secret-key',
    model: 'gemini-3.1-flash-lite',
    allowedOrigin: 'https://friend.github.io',
    checkRateLimit: async () => true,
    fetchImpl: defaultFetch,
    ...overrides,
  };
}

describe('validation helpers', () => {
  it('validates request JSON size and trimmed sign length', () => {
    expect(validateAnalyzeRequestText('{"sign":"  They waved  "}')).toEqual({
      ok: true,
      sign: 'They waved',
    });
    expect(validateAnalyzeRequestText('{"sign":"   "}')).toEqual({
      ok: false,
      reason: 'invalid_sign',
    });
    expect(validateAnalyzeRequestText(JSON.stringify({ sign: 'a'.repeat(201) }))).toEqual({
      ok: false,
      reason: 'invalid_sign',
    });
    expect(validateAnalyzeRequestText(JSON.stringify({ sign: 'a'.repeat(2100) }))).toEqual({
      ok: false,
      reason: 'too_large',
    });
  });

  it('validates Gemini reply types and bounds', () => {
    expect(validateGeminiReplyText('{"points":0,"roast":"Talk to someone you trust."}')).toEqual({
      points: 0,
      roast: 'Talk to someone you trust.',
    });
    expect(validateGeminiReplyText('{"points":3,"roast":"He literally said I love you!"}')).toEqual(
      {
        points: 3,
        roast: 'He literally said I love you!',
      },
    );
    expect(validateGeminiReplyText('{"points":2,"roast":"Too low"}')).toBeNull();
    expect(validateGeminiReplyText('{"points":26,"roast":"Too high"}')).toBeNull();
    expect(validateGeminiReplyText('{"points":10.5,"roast":"Not int"}')).toBeNull();
    expect(
      validateGeminiReplyText(JSON.stringify({ points: 10, roast: 'x'.repeat(201) })),
    ).toBeNull();
  });
});

describe('handleAnalyzeRequest security and API behavior', () => {
  it('rejects missing or disallowed origins with 403', async () => {
    const missingOrigin = await handleAnalyzeRequest(
      makeRequest({ origin: null, body: '{"sign":"hi"}' }),
      makeDeps(),
    );
    expect(missingOrigin.status).toBe(403);

    const wrongOrigin = await handleAnalyzeRequest(
      makeRequest({ origin: 'https://evil.example.com', body: '{"sign":"hi"}' }),
      makeDeps(),
    );
    expect(wrongOrigin.status).toBe(403);
  });

  it('allows localhost origin only on local dev request URLs', async () => {
    const localReq = makeRequest({
      url: 'http://127.0.0.1:8787/api/analyze',
      origin: 'http://localhost:5173',
      body: '{"sign":"They waved"}',
    });
    const localRes = await handleAnalyzeRequest(localReq, makeDeps());
    expect(localRes.status).toBe(200);
    expect(localRes.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');

    const prodWithLocalOrigin = makeRequest({
      url: 'https://worker.example.com/api/analyze',
      origin: 'http://localhost:5173',
      body: '{"sign":"They waved"}',
    });
    const prodRes = await handleAnalyzeRequest(prodWithLocalOrigin, makeDeps());
    expect(prodRes.status).toBe(403);
  });

  it('handles OPTIONS preflight and rejects non-POST methods or wrong paths', async () => {
    const optionsRes = await handleAnalyzeRequest(makeRequest({ method: 'OPTIONS' }), makeDeps());
    expect(optionsRes.status).toBe(204);

    const getRes = await handleAnalyzeRequest(makeRequest({ method: 'GET' }), makeDeps());
    expect(getRes.status).toBe(405);

    const wrongPathRes = await handleAnalyzeRequest(
      makeRequest({ url: 'https://worker.example.com/other', body: '{"sign":"hi"}' }),
      makeDeps(),
    );
    expect(wrongPathRes.status).toBe(404);
  });

  it('enforces rate limiting, JSON content type, and < 2KB body limit', async () => {
    const rateLimited = await handleAnalyzeRequest(
      makeRequest({ body: '{"sign":"hi"}' }),
      makeDeps({ checkRateLimit: async () => false }),
    );
    expect(rateLimited.status).toBe(429);

    const wrongType = await handleAnalyzeRequest(
      makeRequest({ contentType: 'text/plain', body: '{"sign":"hi"}' }),
      makeDeps(),
    );
    expect(wrongType.status).toBe(415);

    const oversized = await handleAnalyzeRequest(
      makeRequest({ body: JSON.stringify({ sign: 'a'.repeat(2048) }) }),
      makeDeps(),
    );
    expect(oversized.status).toBe(413);
  });

  it('calls Gemini with x-goog-api-key header and returns validated AI JSON', async () => {
    const fetchSpy = vi.fn<FetchLike>(
      async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        points: 4,
                        roast: 'He literally said I love you, enjoy the green flag.',
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        ),
    );

    const res = await handleAnalyzeRequest(
      makeRequest({ body: JSON.stringify({ sign: 'He said I love you' }) }),
      makeDeps({ fetchImpl: fetchSpy }),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      points: 4,
      roast: 'He literally said I love you, enjoy the green flag.',
      source: 'ai',
    });

    const [endpoint, init] = fetchSpy.mock.calls[0] ?? [];
    expect(String(endpoint)).toContain('gemini-3.1-flash-lite:generateContent');
    expect(String(endpoint)).not.toContain('test-secret-key');
    const headers = new Headers(init?.headers);
    expect(headers.get('x-goog-api-key')).toBe('test-secret-key');
  });

  it('returns generic 502 error without leaking secrets if Gemini fails or returns invalid schema', async () => {
    const badGemini = await handleAnalyzeRequest(
      makeRequest({ body: '{"sign":"They smiled"}' }),
      makeDeps({
        fetchImpl: async () =>
          new Response('upstream secret error test-secret-key', { status: 500 }),
      }),
    );

    expect(badGemini.status).toBe(502);
    const bodyText = await badGemini.text();
    expect(bodyText).toBe('{"error":"Analysis unavailable"}');
    expect(bodyText).not.toContain('test-secret-key');
  });
});
