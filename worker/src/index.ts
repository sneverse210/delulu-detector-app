import { handleAnalyzeRequest } from './core/analyzeHandler';

export interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  RATE_LIMITER: RateLimitBinding;
  GEMINI_API_KEY: string;
  GEMINI_MODEL?: string;
  ALLOWED_ORIGIN?: string;
}

const worker: ExportedHandler<Env> = {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleAnalyzeRequest(request, {
      apiKey: env.GEMINI_API_KEY ?? '',
      model: env.GEMINI_MODEL,
      allowedOrigin: env.ALLOWED_ORIGIN,
      checkRateLimit: async (clientKey: string): Promise<boolean> => {
        const result = await env.RATE_LIMITER.limit({ key: clientKey });
        return result.success;
      },
    });
  },
};

export default worker;
