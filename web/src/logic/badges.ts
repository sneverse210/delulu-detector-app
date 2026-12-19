import { GAME_CONFIG } from '../config/gameConfig';

export type BadgeId = '3am-analyst' | 'emoji-decoder' | 'spotify-detective' | 'story-watcher';

export interface Badge {
  readonly id: BadgeId;
  readonly title: string;
  readonly description: string;
}

export const BADGE_CATALOG: Record<BadgeId, Badge> = {
  '3am-analyst': {
    id: '3am-analyst',
    title: '3 AM Analyst',
    description: 'Played between midnight and 4 AM.',
  },
  'emoji-decoder': {
    id: 'emoji-decoder',
    title: 'Emoji Decoder',
    description: 'Sign contains or mentions an emoji.',
  },
  'spotify-detective': {
    id: 'spotify-detective',
    title: 'Spotify Detective',
    description: 'Mentioned a song or playlist.',
  },
  'story-watcher': {
    id: 'story-watcher',
    title: 'Story Watcher',
    description: 'Mentioned a story or views.',
  },
};

const EMOJI_CHAR_REGEX = /\p{Extended_Pictographic}/u;
const EMOJI_WORD_REGEX = /\bemojis?\b/i;
const SPOTIFY_WORD_REGEX = /\b(songs?|playlists?|spotify)\b/i;
const STORY_WORD_REGEX = /\b(stor(?:y|ies)|views?)\b/i;

export function isLateNightPlay(now: Date = new Date()): boolean {
  const hour = now.getHours();
  return hour >= GAME_CONFIG.lateNightStartHour && hour < GAME_CONFIG.lateNightEndHour;
}

export function evaluateSignBadges(sign: string, now: Date = new Date()): readonly Badge[] {
  const earned: Badge[] = [];

  if (isLateNightPlay(now)) {
    earned.push(BADGE_CATALOG['3am-analyst']);
  }

  if (EMOJI_CHAR_REGEX.test(sign) || EMOJI_WORD_REGEX.test(sign)) {
    earned.push(BADGE_CATALOG['emoji-decoder']);
  }

  if (SPOTIFY_WORD_REGEX.test(sign)) {
    earned.push(BADGE_CATALOG['spotify-detective']);
  }

  if (STORY_WORD_REGEX.test(sign)) {
    earned.push(BADGE_CATALOG['story-watcher']);
  }

  return earned;
}

export function mergeBadges(
  existing: readonly Badge[],
  incoming: readonly Badge[],
): readonly Badge[] {
  if (incoming.length === 0) {
    return existing;
  }

  const seen = new Set(existing.map((badge) => badge.id));
  const next = [...existing];
  for (const badge of incoming) {
    if (!seen.has(badge.id)) {
      seen.add(badge.id);
      next.push(badge);
    }
  }
  return next;
}
