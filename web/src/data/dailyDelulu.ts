import { GAME_CONFIG } from '../config/gameConfig';

export const DAILY_DELULU_SCENARIOS: readonly string[] = [
  'They liked my story within 3 minutes of me posting it.',
  'They remembered I hate coriander without me reminding them.',
  'They sent a song link with "thought of you when I heard this".',
  'We accidentally brushed hands reaching for the same snack.',
  'They replied "haha yeah" with four extra letters: "hahaaaa".',
  'They viewed my story twice in one afternoon.',
  'They used the exact same niche emoji I always use.',
  'They sat next to me even though three other chairs were free.',
  'They texted "got home safe?" at 11:42 PM.',
  'They changed their Spotify playlist title right after we talked.',
  'They laughed way too hard at my terrible pun.',
  'They asked what my weekend plans are on a Tuesday.',
  'They liked a post I uploaded three weeks ago.',
  'They offered me the last piece of garlic bread.',
  'They always match my texting energy down to the punctuation.',
  'They remembered my pet’s name from one casual conversation.',
  'They stayed online for two minutes after I went offline.',
  'They sent a blurry selfie instead of a normal text reply.',
  'They teased me about my coffee order in front of everyone.',
  'They said "we should go there sometime" about a cafe.',
  'They noticed I got a tiny haircut nobody else saw.',
  'They replied to my message even while out with their friends.',
  'They made eye contact across the room and smiled first.',
  'They saved a seat for me before I even arrived.',
  'They asked for my opinion on which photo to post.',
  'They wished me good luck 10 minutes before my presentation.',
  'They used my nickname when nobody else calls me that.',
  'They sent a voice note instead of typing two sentences.',
  'They lingered by the door for five extra minutes saying bye.',
  'They said "you remind me of my favorite movie character".',
] as const;

const MS_PER_DAY = 86_400_000;

export function getDailyDeluluIndex(date: Date = new Date()): number {
  const utcMidnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNumber = Math.floor(utcMidnight / MS_PER_DAY);
  const count = DAILY_DELULU_SCENARIOS.length || GAME_CONFIG.dailyScenarioCount;
  return ((dayNumber % count) + count) % count;
}

export function getDailyDelulu(date: Date = new Date()): string {
  const index = getDailyDeluluIndex(date);
  return DAILY_DELULU_SCENARIOS[index] ?? DAILY_DELULU_SCENARIOS[0] ?? '';
}
