import { GAME_CONFIG } from '../config/gameConfig';
import type { AnalyzeSignResponse } from './gameEngine';

export const FALLBACK_ROASTS: readonly string[] = [
  'Bestie, that is just basic human politeness.',
  'You built a whole rom-com out of a three-second interaction.',
  'Even a Magic 8-Ball would tell you to hydrate first.',
  'Somewhere, a screenwriter is taking notes on your imagination.',
  'That might just mean they were near their phone.',
  'Your overthinking is working overtime without holiday pay.',
  'Hold on, let us not pick out matching towels just yet.',
  'It is giving polite acquaintance, not secret soulmate.',
  'You are reading a novel where they wrote a sticky note.',
  'Are we sure this is not just Tuesday?',
  'Careful, you might pull a muscle reaching that far.',
  'That is adorable, and also 95 percent your own soundtrack.',
  'They probably forgot they did that five minutes later.',
  'The group chat needs a restraining order on this theory.',
  'Plot twist: they do that to the barista too.',
  'Your brain turned a breadcrumb into a five-course dinner.',
  'Sweetie, put down the red string and corkboard.',
  'That is barely a clue, let alone a confession.',
  'You deserve a gold medal in creative interpretation.',
  'My Wi-Fi signal is stronger than that hint.',
  'Okay detective, maybe close at least two browser tabs.',
  'That could mean anything, including literally nothing.',
  'Your imagination is doing all the heavy lifting here.',
  'Not everything is a coded Taylor Swift Easter egg.',
  'Take a deep breath and step away from the horoscope.',
  'That was friendliness, not a marriage proposal.',
  'You turned a coincidence into a season finale.',
  'Honestly, respect the dedication to the delusion.',
  'Let us wait for a sign visible without a microscope.',
  'Strong main-character energy, questionable evidence.',
] as const;

export function getRandomIntInclusive(
  min: number,
  max: number,
  rng: () => number = Math.random,
): number {
  const low = Math.ceil(min);
  const high = Math.floor(max);
  return Math.floor(rng() * (high - low + 1)) + low;
}

export function getFallbackRoast(rng: () => number = Math.random): AnalyzeSignResponse {
  const index = Math.floor(rng() * FALLBACK_ROASTS.length);
  const safeIndex = Math.min(Math.max(index, 0), FALLBACK_ROASTS.length - 1);
  const roast = FALLBACK_ROASTS[safeIndex] ?? FALLBACK_ROASTS[0] ?? 'Take a deep breath, bestie.';
  const points = getRandomIntInclusive(GAME_CONFIG.minSignPoints, GAME_CONFIG.maxSignPoints, rng);

  return {
    points,
    roast,
    source: 'fallback',
  };
}
