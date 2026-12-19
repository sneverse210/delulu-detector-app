import { GAME_CONFIG } from '../config/gameConfig';

export interface RareEvent {
  readonly id: string;
  readonly label: string;
  readonly transformPoints: (basePoints: number) => number;
}

export interface AppliedRareEvent {
  readonly id: string;
  readonly label: string;
  readonly basePoints: number;
  readonly finalPoints: number;
}

export const RARE_EVENTS: readonly RareEvent[] = [
  {
    id: 'mercury-retrograde',
    label: 'Mercury retrograde: points doubled!',
    transformPoints: (basePoints) => basePoints * 2,
  },
  {
    id: 'group-chat-cosign',
    label: 'Group chat co-signed: +10 bonus pts!',
    transformPoints: (basePoints) => basePoints + 10,
  },
  {
    id: 'full-moon-boost',
    label: 'Full moon energy: points doubled!',
    transformPoints: (basePoints) => basePoints * 2,
  },
] as const;

export function rollRareEvent(
  basePoints: number,
  rng: () => number = Math.random,
): AppliedRareEvent | null {
  if (basePoints <= GAME_CONFIG.safetySignPoints) {
    return null;
  }

  if (rng() >= 1 / GAME_CONFIG.rareEventOdds) {
    return null;
  }

  const eventIndex = Math.floor(rng() * RARE_EVENTS.length);
  const safeIndex = Math.min(Math.max(eventIndex, 0), RARE_EVENTS.length - 1);
  const event = RARE_EVENTS[safeIndex] ?? RARE_EVENTS[0];
  if (!event) {
    return null;
  }

  return {
    id: event.id,
    label: event.label,
    basePoints,
    finalPoints: event.transformPoints(basePoints),
  };
}
