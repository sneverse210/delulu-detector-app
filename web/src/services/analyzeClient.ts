import { GAME_CONFIG } from '../config/gameConfig';
import { getFallbackRoast } from '../logic/fallbackRoasts';
import type { AnalyzeSignResponse } from '../logic/gameEngine';

export interface AnalyzeClientOptions {
  readonly apiUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
  readonly fallbackDelayMs?: number;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, ms);

    const onAbort = (): void => {
      window.clearTimeout(timer);
      cleanup();
      reject(new DOMException('Aborted', 'AbortError'));
    };

    const cleanup = (): void => {
      signal?.removeEventListener('abort', onAbort);
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function isValidApiResponse(payload: unknown): payload is AnalyzeSignResponse {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return false;
  }

  const record = payload as Record<string, unknown>;
  const { points, roast, source } = record;

  if (source !== 'ai') {
    return false;
  }
  if (typeof points !== 'number' || !Number.isInteger(points)) {
    return false;
  }
  const validPoints =
    points === GAME_CONFIG.safetySignPoints ||
    (points >= GAME_CONFIG.minSignPoints && points <= GAME_CONFIG.maxSignPoints);
  if (!validPoints) {
    return false;
  }
  if (typeof roast !== 'string') {
    return false;
  }

  const trimmed = roast.trim();
  return trimmed.length > 0 && trimmed.length <= GAME_CONFIG.maxSignLength;
}

function normalizeEndpoint(baseUrl: string): string | null {
  const trimmed = baseUrl.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    const cleanedPath = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${cleanedPath}/api/analyze`;
  } catch {
    return null;
  }
}

export async function analyzeSign(
  sign: string,
  signal?: AbortSignal,
  options: AnalyzeClientOptions = {},
): Promise<AnalyzeSignResponse> {
  const configuredUrl = options.apiUrl ?? import.meta.env.VITE_API_URL ?? '';
  const endpoint = normalizeEndpoint(configuredUrl);

  if (!endpoint) {
    const delay = options.fallbackDelayMs ?? GAME_CONFIG.fallbackDelayMs;
    if (delay > 0) {
      await sleep(delay, signal);
    }
    return getFallbackRoast();
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? GAME_CONFIG.apiTimeoutMs;
  const requestController = new AbortController();
  let timedOut = false;

  const onCallerAbort = (): void => {
    requestController.abort();
  };

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  signal?.addEventListener('abort', onCallerAbort, { once: true });

  const timeoutHandle = globalThis.setTimeout(() => {
    timedOut = true;
    requestController.abort();
  }, timeoutMs);

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sign }),
      signal: requestController.signal,
    });

    if (!response.ok) {
      return getFallbackRoast();
    }

    const data: unknown = await response.json();
    if (!isValidApiResponse(data)) {
      return getFallbackRoast();
    }

    return {
      points: data.points,
      roast: data.roast.trim(),
      source: 'ai',
    };
  } catch (error) {
    if (signal?.aborted && !timedOut) {
      throw error instanceof DOMException && error.name === 'AbortError'
        ? error
        : new DOMException('Aborted', 'AbortError');
    }
    return getFallbackRoast();
  } finally {
    globalThis.clearTimeout(timeoutHandle);
    signal?.removeEventListener('abort', onCallerAbort);
  }
}
