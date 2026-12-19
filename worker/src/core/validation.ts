import { WORKER_CONFIG } from './config';

export interface ValidatedGeminiReply {
  readonly points: number;
  readonly roast: string;
}

export type BodyValidationResult =
  | { readonly ok: true; readonly sign: string }
  | { readonly ok: false; readonly reason: 'too_large' | 'invalid_json' | 'invalid_sign' };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getUtf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

export function validateAnalyzeRequestText(rawBody: string): BodyValidationResult {
  if (getUtf8ByteLength(rawBody) >= WORKER_CONFIG.maxBodyBytes) {
    return { ok: false, reason: 'too_large' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }

  if (!isRecord(parsed) || typeof parsed.sign !== 'string') {
    return { ok: false, reason: 'invalid_sign' };
  }

  const trimmed = parsed.sign.trim();
  if (
    trimmed.length < WORKER_CONFIG.minSignLength ||
    trimmed.length > WORKER_CONFIG.maxSignLength
  ) {
    return { ok: false, reason: 'invalid_sign' };
  }

  return { ok: true, sign: trimmed };
}

export function isValidAnalyzePoints(points: unknown): points is number {
  if (typeof points !== 'number' || !Number.isInteger(points)) {
    return false;
  }
  return (
    points === WORKER_CONFIG.safetySignPoints ||
    (points >= WORKER_CONFIG.minSignPoints && points <= WORKER_CONFIG.maxSignPoints)
  );
}

export function validateGeminiReplyText(rawJsonText: string): ValidatedGeminiReply | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) {
    return null;
  }

  if (!isValidAnalyzePoints(parsed.points)) {
    return null;
  }

  if (typeof parsed.roast !== 'string') {
    return null;
  }

  const trimmedRoast = parsed.roast.trim();
  if (trimmedRoast.length < 1 || trimmedRoast.length > WORKER_CONFIG.maxRoastLength) {
    return null;
  }

  return {
    points: parsed.points,
    roast: trimmedRoast,
  };
}
