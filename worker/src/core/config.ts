export const WORKER_CONFIG = {
  analyzePath: '/api/analyze',
  maxBodyBytes: 2048,
  minSignLength: 1,
  maxSignLength: 200,
  minSignPoints: 3,
  maxSignPoints: 25,
  safetySignPoints: 0,
  maxRoastLength: 200,
  defaultGeminiModel: 'gemini-3.1-flash-lite',
  geminiEndpointBase: 'https://generativelanguage.googleapis.com/v1beta/models',
  geminiTimeoutMs: 7000,
  rateLimitWindowSeconds: 60,
} as const;
