import { getGeminiModel, getGeminiModelCandidates, isGeminiConfigured } from '../../config/gemini';
import { AppError } from '../../exceptions/app-error';
import { extractJsonObject } from '../../common/utils/ai-parse.util';
import {
  isGeminiQuotaOrRateLimitError,
  isGeminiRecoverableError,
  isGeminiModelNotFoundError,
} from '../../common/utils/gemini-error.util';

/** Thrown when all Gemini models failed (quota, 404, etc.) — triggers app-level fallback. */
export class GeminiUnavailableError extends Error {
  constructor(message = 'Gemini API unavailable (quota or model error)') {
    super(message);
    this.name = 'GeminiUnavailableError';
  }
}

/** @deprecated Use GeminiUnavailableError */
export const GeminiQuotaError = GeminiUnavailableError;

export const geminiService = {
  isAvailable(): boolean {
    return isGeminiConfigured();
  },

  isRecoverableError(err: unknown): boolean {
    return (
      err instanceof GeminiUnavailableError ||
      isGeminiRecoverableError(err)
    );
  },

  /** Alias for chat/recommendation fallback checks. */
  isQuotaError(err: unknown): boolean {
    return this.isRecoverableError(err);
  },

  assertAvailable(): void {
    if (!this.isAvailable()) {
      throw new AppError(
        'AI service is not configured. Contact administrator.',
        503,
      );
    }
  },

  async generateText(systemInstruction: string, userPrompt: string): Promise<string> {
    this.assertAvailable();
    const models = getGeminiModelCandidates();
    let lastError: unknown;

    for (const modelName of models) {
      try {
        const model = getGeminiModel(systemInstruction, modelName);
        const result = await model.generateContent(userPrompt);
        const text = result.response.text();
        if (!text?.trim()) {
          throw new AppError('Empty response from AI model', 502);
        }
        return text.trim();
      } catch (err) {
        lastError = err;
        if (isGeminiQuotaOrRateLimitError(err)) {
          console.warn(`[Gemini] Quota/rate limit on model "${modelName}"`);
          continue;
        }
        if (isGeminiModelNotFoundError(err)) {
          console.warn(`[Gemini] Model not found or unsupported: "${modelName}"`);
          continue;
        }
        throw err;
      }
    }

    console.warn('[Gemini] All model candidates failed:', lastError);
    throw new GeminiUnavailableError();
  },

  async generateJson<T>(systemInstruction: string, userPrompt: string): Promise<T> {
    const raw = await this.generateText(
      `${systemInstruction}\n\nRespond with valid JSON only. No markdown.`,
      userPrompt,
    );
    try {
      return extractJsonObject(raw) as T;
    } catch {
      throw new AppError('AI returned invalid JSON', 502);
    }
  },
};
