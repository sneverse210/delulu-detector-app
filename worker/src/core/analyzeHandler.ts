import { WORKER_CONFIG } from './config';
import { buildCorsHeaders, resolveAllowedOrigin } from './cors';
import { callGeminiAnalyze, type FetchLike } from './geminiClient';
import { validateAnalyzeRequestText } from './validation';

export interface AnalyzeDependencies {
  readonly apiKey: string;
  readonly model?: string;
  readonly allowedOrigin?: string;
  readonly checkRateLimit: (clientKey: string) => Promise<boolean>;
  readonly fetchImpl?: FetchLike;
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  corsHeaders: Record<string, string>,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders,
      ...extraHeaders,
    },
  });
}

async function readBoundedText(
  request: Request,
  maxBytesExclusive: number,
): Promise<string | null> {
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength >= maxBytesExclusive) {
      return null;
    }
  }

  if (!request.body) {
    return '';
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (!value) {
      continue;
    }
    totalBytes += value.byteLength;
    if (totalBytes >= maxBytesExclusive) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder().decode(combined);
}

function getClientKey(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP')?.trim();
  if (cfIp) {
    return cfIp;
  }
  const forwarded = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim();
  if (forwarded) {
    return forwarded;
  }
  return 'local-client';
}

export async function handleAnalyzeRequest(
  request: Request,
  deps: AnalyzeDependencies,
): Promise<Response> {
  const url = new URL(request.url);
  const allowedOrigin = resolveAllowedOrigin(request, deps.allowedOrigin);
  const corsHeaders = buildCorsHeaders(allowedOrigin);

  if (!allowedOrigin) {
    return jsonResponse(403, { error: 'Forbidden' }, corsHeaders);
  }

  if (url.pathname !== WORKER_CONFIG.analyzePath) {
    return jsonResponse(404, { error: 'Not found' }, corsHeaders);
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...corsHeaders,
      },
    });
  }

  if (request.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed' }, corsHeaders, {
      Allow: 'POST, OPTIONS',
    });
  }

  const allowed = await deps.checkRateLimit(getClientKey(request));
  if (!allowed) {
    return jsonResponse(429, { error: 'Too many requests' }, corsHeaders, {
      'Retry-After': String(WORKER_CONFIG.rateLimitWindowSeconds),
    });
  }

  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(415, { error: 'Unsupported media type' }, corsHeaders);
  }

  const rawBody = await readBoundedText(request, WORKER_CONFIG.maxBodyBytes);
  if (rawBody === null) {
    return jsonResponse(413, { error: 'Payload too large' }, corsHeaders);
  }

  const bodyCheck = validateAnalyzeRequestText(rawBody);
  if (!bodyCheck.ok) {
    if (bodyCheck.reason === 'too_large') {
      return jsonResponse(413, { error: 'Payload too large' }, corsHeaders);
    }
    return jsonResponse(400, { error: 'Invalid input' }, corsHeaders);
  }

  const reply = await callGeminiAnalyze({
    sign: bodyCheck.sign,
    apiKey: deps.apiKey,
    model: deps.model ?? WORKER_CONFIG.defaultGeminiModel,
    fetchImpl: deps.fetchImpl,
  });

  if (!reply) {
    return jsonResponse(502, { error: 'Analysis unavailable' }, corsHeaders);
  }

  return jsonResponse(
    200,
    {
      points: reply.points,
      roast: reply.roast,
      source: 'ai',
    },
    corsHeaders,
  );
}
