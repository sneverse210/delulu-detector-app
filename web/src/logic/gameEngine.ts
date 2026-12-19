import { GAME_CONFIG, SCORE_TIERS } from '../config/gameConfig';
import { evaluateSignBadges, mergeBadges, type Badge } from './badges';
import { rollRareEvent, type AppliedRareEvent } from './rareEvents';

export type SignSource = 'ai' | 'fallback';

export interface AnalyzeSignResponse {
  readonly points: number;
  readonly roast: string;
  readonly source: SignSource;
}

export interface SignEntry {
  readonly id: string;
  readonly sign: string;
  readonly basePoints: number;
  readonly points: number;
  readonly roast: string;
  readonly source: SignSource;
  readonly isSafetyReply: boolean;
  readonly rareEvent: AppliedRareEvent | null;
  readonly earnedBadges: readonly Badge[];
}

export type ReactionKind = 'laugh' | 'love';

export type GameStatus = 'playing' | 'finished';
export type GameEndReason = 'max_signs' | 'max_score' | 'locked' | null;

export interface GameState {
  readonly entries: readonly SignEntry[];
  readonly badges: readonly Badge[];
  readonly score: number;
  readonly status: GameStatus;
  readonly endReason: GameEndReason;
}

export type ValidationResult =
  { readonly ok: true; readonly value: string } | { readonly ok: false; readonly error: string };

export interface ApplySignOptions {
  readonly rng?: () => number;
  readonly now?: Date;
}

export function createInitialGameState(): GameState {
  return {
    entries: [],
    badges: [],
    score: GAME_CONFIG.minScore,
    status: 'playing',
    endReason: null,
  };
}

export function validateSignInput(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (trimmed.length < GAME_CONFIG.minSignLength) {
    return {
      ok: false,
      error: 'Enter a sign first.',
    };
  }
  if (trimmed.length > GAME_CONFIG.maxSignLength) {
    return {
      ok: false,
      error: `Keep your sign under ${GAME_CONFIG.maxSignLength} characters.`,
    };
  }
  return {
    ok: true,
    value: trimmed,
  };
}

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) {
    return GAME_CONFIG.minScore;
  }
  const rounded = Math.round(score);
  return Math.min(Math.max(rounded, GAME_CONFIG.minScore), GAME_CONFIG.maxScore);
}

export function normalizeSignPoints(points: number): number {
  if (points === GAME_CONFIG.safetySignPoints) {
    return GAME_CONFIG.safetySignPoints;
  }
  if (!Number.isFinite(points)) {
    return GAME_CONFIG.minSignPoints;
  }
  const rounded = Math.round(points);
  return Math.min(Math.max(rounded, GAME_CONFIG.minSignPoints), GAME_CONFIG.maxSignPoints);
}

export function getTitleForScore(score: number): string {
  const clamped = clampScore(score);
  const tier = SCORE_TIERS.find((item) => clamped >= item.min && clamped <= item.max);
  return tier?.title ?? SCORE_TIERS[0]?.title ?? 'Suspiciously Sane';
}

export function isSafetyPoints(points: number): boolean {
  return points === GAME_CONFIG.safetySignPoints;
}

export function getReactionTypeForPoints(points: number): ReactionKind | null {
  if (points <= GAME_CONFIG.safetySignPoints) {
    return null;
  }
  if (points >= GAME_CONFIG.highDeluluThreshold) {
    return 'laugh';
  }
  if (points <= GAME_CONFIG.lowDeluluMax) {
    return 'love';
  }
  return null;
}

export function canLockResult(state: GameState): boolean {
  return state.status === 'playing' && state.entries.length >= 1;
}

export function applySignResult(
  state: GameState,
  sign: string,
  response: AnalyzeSignResponse,
  id: string,
  options: ApplySignOptions = {},
): GameState {
  if (state.status !== 'playing') {
    return state;
  }

  const basePoints = normalizeSignPoints(response.points);
  const safety = isSafetyPoints(basePoints);
  const rareEvent = safety ? null : rollRareEvent(basePoints, options.rng);
  const finalPoints = rareEvent ? rareEvent.finalPoints : basePoints;
  const signBadges = safety ? [] : evaluateSignBadges(sign, options.now);

  const entry: SignEntry = {
    id,
    sign,
    basePoints,
    points: finalPoints,
    roast: response.roast,
    source: response.source,
    isSafetyReply: safety,
    rareEvent,
    earnedBadges: signBadges,
  };

  const nextEntries = [...state.entries, entry];
  const nextBadges = mergeBadges(state.badges, signBadges);
  const nextScore = safety ? state.score : clampScore(state.score + finalPoints);

  if (nextScore >= GAME_CONFIG.maxScore) {
    return {
      ...state,
      entries: nextEntries,
      badges: nextBadges,
      score: GAME_CONFIG.maxScore,
      status: 'finished',
      endReason: 'max_score',
    };
  }

  if (nextEntries.length >= GAME_CONFIG.maxSigns) {
    return {
      ...state,
      entries: nextEntries,
      badges: nextBadges,
      score: nextScore,
      status: 'finished',
      endReason: 'max_signs',
    };
  }

  return {
    ...state,
    entries: nextEntries,
    badges: nextBadges,
    score: nextScore,
    status: 'playing',
    endReason: null,
  };
}

export function lockGameResult(state: GameState): GameState {
  if (!canLockResult(state)) {
    return state;
  }
  return {
    ...state,
    status: 'finished',
    endReason: 'locked',
  };
}

export function getBestRoast(entries: readonly SignEntry[]): SignEntry | null {
  let best: SignEntry | null = null;
  for (const entry of entries) {
    if (entry.isSafetyReply || entry.points <= GAME_CONFIG.safetySignPoints) {
      continue;
    }
    if (!best || entry.points > best.points) {
      best = entry;
    }
  }
  return best;
}
