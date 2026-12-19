import { WORKER_CONFIG } from './config';
import { DELULU_SYSTEM_PROMPT } from './prompt';
import { validateGeminiReplyText, type ValidatedGeminiReply } from './validation';

export type FetchLike = typeof fetch;

interface GeminiGenerateResponse {
  readonly candidates?: readonly {
    readonly content?: {
      readonly parts?: readonly {
        readonly text?: string;
      }[];
    };
  }[];
}

export interface GeminiCallOptions {
  readonly sign: string;
  readonly apiKey: string;
  readonly model: string;
  readonly fetchImpl?: FetchLike;
  readonly timeoutMs?: number;
}

export async function callGeminiAnalyze({
  sign,
  apiKey,
  model,
  fetchImpl = fetch,
  timeoutMs = WORKER_CONFIG.geminiTimeoutMs,
}: GeminiCallOptions): Promise<ValidatedGeminiReply | null> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return null;
  }

  const modelName = model.trim() || WORKER_CONFIG.defaultGeminiModel;
  const endpoint = `${WORKER_CONFIG.geminiEndpointBase}/${encodeURIComponent(modelName)}:generateContent`;

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': trimmedKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: DELULU_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: sign }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              points: { type: 'INTEGER' },
              roast: { type: 'STRING' },
            },
            required: ['points', 'roast'],
          },
          temperature: 0.7,
          maxOutputTokens: 120,
        },
      }),
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as GeminiGenerateResponse;
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof rawText !== 'string') {
      return null;
    }

    return validateGeminiReplyText(rawText);
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutHandle);
  }
}
