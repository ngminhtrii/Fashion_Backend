import { geminiService } from "./gemini.service";
import {
  CASUAL_CHAT_INTENT,
  ExtractedIntent,
  RawExtractedIntent,
} from "../../types/ai/intent.types";
import {
  fallbackIntentFromMessage,
  normalizeExtractedIntent,
} from "../../common/utils/intent-normalizer.util";
import { INTENT_EXTRACTION_SYSTEM_PROMPT } from "./prompt/intent-extraction.prompt";
import { queryNormalizerService } from "./query-normalizer.service";

const applyFallbackKeywordNormalization = (
  intent: ExtractedIntent,
  rawMessage: string,
): ExtractedIntent => {
  if (
    intent.intent !== "product_search" &&
    intent.intent !== "outfit_recommendation"
  ) {
    return intent;
  }

  const normalized = queryNormalizerService.normalize(rawMessage);
  return {
    ...intent,
    keywords: normalized || intent.keywords,
  };
};

export const intentExtractorService = {
  /**
   * Trích xuất intent từ tin nhắn
   * @param message Tin nhắn
   * @returns Intent
   */
  async extract(message: string): Promise<{
    intent: ExtractedIntent;
    source: "gemini" | "fallback";
  }> {
    const trimmed = message.trim();
    if (!trimmed) {
      return { intent: CASUAL_CHAT_INTENT, source: "fallback" };
    }

    if (!geminiService.isAvailable()) {
      const intent = applyFallbackKeywordNormalization(
        fallbackIntentFromMessage(trimmed),
        trimmed,
      );
      console.info("[Intent] Gemini unavailable — rule fallback", {
        intent: intent.intent,
      });
      return { intent, source: "fallback" };
    }

    try {
      const raw = await geminiService.generateJson<RawExtractedIntent>(
        INTENT_EXTRACTION_SYSTEM_PROMPT,
        trimmed,
      );
      const intent = normalizeExtractedIntent(raw, trimmed);
      console.info("[Intent] Extracted", {
        intent: intent.intent,
        categorySlug: intent.categorySlug,
        keywords: intent.keywords.slice(0, 80),
        source: "gemini",
      });
      return { intent, source: "gemini" };
    } catch (err) {
      if (geminiService.isQuotaError(err)) {
        console.warn("[Intent] Gemini quota — fallback intent");
        const intent = applyFallbackKeywordNormalization(
          fallbackIntentFromMessage(trimmed),
          trimmed,
        );
        return { intent, source: "fallback" };
      }
      console.warn(
        "[Intent] Gemini invalid/failed — casual_chat fallback",
        err,
      );
      return { intent: CASUAL_CHAT_INTENT, source: "fallback" };
    }
  },
};
