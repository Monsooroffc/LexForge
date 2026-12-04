import { GoogleGenAI, ThinkingLevel } from '@google/genai';

/**
 * Centralized Gemini model configuration for LexForge.
 * All five specialist agents reference this single module so model
 * updates and API settings remain consistent across the backend.
 */
const VALID_GEMINI_MODEL_PATTERN = /^gemini-[a-z0-9][a-z0-9.\-]{1,60}$/i;

function resolveModelId(envValue: string | undefined, fallback: string): string {
  const trimmed = envValue?.trim();
  if (trimmed && VALID_GEMINI_MODEL_PATTERN.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export const LEXFORGE_MODEL_CONFIG = {
  modelId: resolveModelId(process.env.LEXFORGE_GEMINI_MODEL, 'gemini-3.1-flash-lite'),
  fallbackModelId: 'gemini-4-hydrogen',
  thinkingLevel: ThinkingLevel.MEDIUM,
  deepThinkingLevel: ThinkingLevel.HIGH,
  maxRetries: 2,
  retryBaseDelayMs: 900,
} as const;

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0 && key !== 'MY_GEMINI_API_KEY');
}

export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Configure GEMINI_API_KEY in your environment secrets to run multi-agent regulatory analysis.'
    );
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientUnavailable(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('overloaded');
}

export async function withRetry<T>(
  label: string,
  fn: (modelId: string) => Promise<T>,
  maxRetries: number = LEXFORGE_MODEL_CONFIG.maxRetries
): Promise<T> {
  let lastError: unknown;
  let currentModel: string = LEXFORGE_MODEL_CONFIG.modelId;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn(currentModel);
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      if (
        message.includes('API_KEY_INVALID') ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('400') ||
        message.includes('403') ||
        message.includes('404')
      ) {
        throw err;
      }
      if (
        isTransientUnavailable(err) &&
        currentModel !== LEXFORGE_MODEL_CONFIG.fallbackModelId
      ) {
        currentModel = LEXFORGE_MODEL_CONFIG.fallbackModelId;
      }
      if (attempt < maxRetries) {
        const delay = LEXFORGE_MODEL_CONFIG.retryBaseDelayMs * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw new Error(
    `${label} failed after ${maxRetries + 1} attempts: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}
