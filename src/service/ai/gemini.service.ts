import {
  getGeminiModel,
  getGeminiModelCandidates,
  isGeminiConfigured,
} from "../../config/gemini";
import { AppError } from "../../exceptions/app-error";
import { ErrorVi } from "../../common/constants/error-messages.vi";
import { extractJsonObject } from "../../common/utils/ai-parse.util";
import {
  isGeminiQuotaOrRateLimitError,
  isGeminiRecoverableError,
  isGeminiModelNotFoundError,
} from "../../common/utils/gemini-error.util";

export class GeminiUnavailableError extends Error {
  constructor(message = ErrorVi.AI_UNAVAILABLE) {
    super(message);
    this.name = "GeminiUnavailableError";
  }
}

export const GeminiQuotaError = GeminiUnavailableError;

export const geminiService = {
  /**
   * Kiểm tra xem Gemini có khả dụng không
   * @returns boolean
   */
  isAvailable(): boolean {
    return isGeminiConfigured();
  },

  /**
   * Kiểm tra xem lỗi có khả phục hồi không
   * @param err Lỗi
   * @returns boolean
   */
  isRecoverableError(err: unknown): boolean {
    return (
      err instanceof GeminiUnavailableError || isGeminiRecoverableError(err)
    );
  },

  /**
   * Kiểm tra xem lỗi có phải là lỗi quota không
   * @param err Lỗi
   * @returns boolean
   */
  isQuotaError(err: unknown): boolean {
    return this.isRecoverableError(err);
  },

  /**
   * Kiểm tra xem Gemini có khả dụng không
   * @throws AppError
   */
  assertAvailable(): void {
    if (!this.isAvailable()) {
      throw new AppError(ErrorVi.AI_NOT_CONFIGURED, 503);
    }
  },

  /**
   * Tạo văn bản từ hệ thống và người dùng
   * @param systemInstruction Hệ thống
   * @param userPrompt Người dùng
   * @returns Promise<string>
   */
  async generateText(
    systemInstruction: string,
    userPrompt: string,
  ): Promise<string> {
    this.assertAvailable();
    const models = getGeminiModelCandidates();
    let lastError: unknown;

    for (const modelName of models) {
      try {
        const model = getGeminiModel(systemInstruction, modelName);
        const result = await model.generateContent(userPrompt);
        const text = result.response.text();
        if (!text?.trim()) {
          throw new AppError(ErrorVi.AI_EMPTY_RESPONSE, 502);
        }
        return text.trim();
      } catch (err) {
        lastError = err;
        if (isGeminiQuotaOrRateLimitError(err)) {
          console.warn(`[Gemini] Quota/rate limit on model "${modelName}"`);
          continue;
        }
        if (isGeminiModelNotFoundError(err)) {
          console.warn(
            `[Gemini] Model not found or unsupported: "${modelName}"`,
          );
          continue;
        }
        throw err;
      }
    }

    console.warn("[Gemini] All model candidates failed:", lastError);
    throw new GeminiUnavailableError();
  },

  /**
   * Tạo JSON từ hệ thống và người dùng
   * @param systemInstruction Hệ thống
   * @param userPrompt Người dùng
   * @returns Promise<T>
   */
  async generateJson<T>(
    systemInstruction: string,
    userPrompt: string,
  ): Promise<T> {
    const raw = await this.generateText(
      `${systemInstruction}\n\nRespond with valid JSON only. No markdown.`,
      userPrompt,
    );
    try {
      return extractJsonObject(raw) as T;
    } catch {
      throw new AppError(ErrorVi.AI_INVALID_JSON, 502);
    }
  },
};
