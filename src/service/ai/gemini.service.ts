import {
  getGeminiModel,
  getGeminiModelCandidates,
  isGeminiConfigured,
  type GeminiCallOptions,
} from "../../config/gemini";
import { FinishReason } from "@google/generative-ai";
import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../../common/constants/error-messages.vi";
import { extractJsonObject } from "../../common/utils/ai-parse.util";
import {
  isGeminiQuotaOrRateLimitError,
  isGeminiRecoverableError,
  isGeminiModelNotFoundError,
} from "../../common/utils/gemini-error.util";

export class GeminiUnavailableError extends Error {
  constructor(message = ErrorMessages.AI_UNAVAILABLE) {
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
      throw new AppError(ErrorMessages.AI_NOT_CONFIGURED, 503);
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
    options?: GeminiCallOptions,
  ): Promise<string> {
    this.assertAvailable();
    const models = getGeminiModelCandidates();

    for (const modelName of models) {
      try {
        const model = getGeminiModel(systemInstruction, modelName, options);
        const result = await model.generateContent(userPrompt);
        const finish = result.response.candidates?.[0]?.finishReason;
        if (finish === FinishReason.MAX_TOKENS) {
          throw new AppError(ErrorMessages.AI_OUTPUT_TRUNCATED, 502);
        }
        const text = result.response.text();
        if (!text?.trim()) {
          throw new AppError(ErrorMessages.AI_EMPTY_RESPONSE, 502);
        }
        return text.trim();
      } catch (err) {
        if (err instanceof AppError) throw err;
        if (isGeminiQuotaOrRateLimitError(err)) {
          continue;
        }
        if (isGeminiModelNotFoundError(err)) {
          continue;
        }
        throw err;
      }
    }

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
    options?: GeminiCallOptions,
  ): Promise<T> {
    const raw = await this.generateText(
      `${systemInstruction}\n\nRespond with valid JSON only. No markdown.`,
      userPrompt,
      options,
    );
    try {
      return extractJsonObject(raw) as T;
    } catch {
      throw new AppError(ErrorMessages.AI_INVALID_JSON, 502);
    }
  },
};
