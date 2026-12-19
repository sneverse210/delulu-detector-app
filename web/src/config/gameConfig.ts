export interface ScoreTier {
  readonly min: number;
  readonly max: number;
  readonly title: string;
}

export const GAME_CONFIG = {
  maxSigns: 5,
  minScore: 0,
  maxScore: 100,
  minSignPoints: 3,
  maxSignPoints: 25,
  safetySignPoints: 0,
  minSignLength: 1,
  maxSignLength: 200,
  maxRealityChecks: 2,
  realityCheckGroundedDelta: -10,
  realityCheckDodgingDelta: 8,
  rareEventOdds: 15,
  lateNightStartHour: 0,
  lateNightEndHour: 4,
  dailyScenarioCount: 30,
  screenShakeThreshold: 20,
  confettiCount: 36,
  shareCardWidth: 720,
  shareCardHeight: 960,
  apiTimeoutMs: 8000,
  meterSegments: 20,
  loadingRotateMs: 1200,
  fallbackDelayMs: 650,
  muteStorageKey: 'delulu-detector-muted',
} as const;

export const LOADING_LINES: readonly string[] = [
  'Consulting your group chat...',
  'Zooming into their profile picture...',
  'Planning the wedding...',
];

export const SCORE_TIERS: readonly ScoreTier[] = [
  { min: 0, max: 20, title: 'Suspiciously Sane' },
  { min: 21, max: 40, title: 'Mildly Hopeful' },
  { min: 41, max: 60, title: 'Delulu Intern' },
  { min: 61, max: 80, title: 'Senior Delulu Engineer' },
  { min: 81, max: 99, title: 'Chief Delusion Officer' },
  { min: 100, max: 100, title: '404: Reality Not Found' },
] as const;

export const APP_COPY = {
  title: 'DELULU DETECTOR',
  tagline: 'Scientifically unverified. Emotionally accurate.',
  startButton: 'Start diagnosis',
  realityCheckButton: 'Reality Check',
  lockResultButton: 'Lock result',
  shareButton: 'Share',
  playAgainButton: 'Play again',
  sendButton: 'Analyze',
  inputPlaceholder: 'Type a "sign" they gave you...',
  safetyFallbackNote: 'No diagnosis for this one — please take care of yourself.',
} as const;
