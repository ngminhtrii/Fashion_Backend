import { geminiService } from "./gemini.service";
import { ExtractedIntent } from "../../types/ai/intent.types";
import { AIRecommendationResponse } from "../../types/ai/product-search.types";
import { toChatProductSummary } from "../../mapper/ai-product.mapper";
import { ProductSearchHit } from "../../types/ai/product-search.types";
import { buildChatResponseSystemPrompt } from "./prompt/chat-response.prompt";
import type { FitAssessment } from "../../common/utils/size-fit.util";

export const aiResponseService = {
  /**
   * Tạo phản hồi chat từ hệ thống và người dùng
   * @param options Options
   * @returns Promise<AIRecommendationResponse>
   */
  async generateChatReply(options: {
    message: string;
    historyText: string;
    intent: ExtractedIntent;
    toolData: string;
    products: ProductSearchHit[];
    userId?: string;
    aiUnavailable?: boolean;
    fitAssessment?: FitAssessment | null;
  }): Promise<AIRecommendationResponse> {
    const suggestions =
      options.fitAssessment?.followUpSuggestions?.length
        ? options.fitAssessment.followUpSuggestions
        : [
            "Tìm áo oversize nam",
            "Gợi ý đồ đi cafe",
            "Chính sách đổi trả",
          ];

    if (options.aiUnavailable || !geminiService.isAvailable()) {
      return {
        text: this.templateReply(
          options.toolData,
          options.message,
          options.userId,
          false,
          options.fitAssessment,
        ),
        suggestions,
      };
    }

    const matched = options.products.map(toChatProductSummary);
    const system = buildChatResponseSystemPrompt(options.userId);
    const userPrompt = `EXTRACTED_INTENT:
${JSON.stringify(options.intent)}

MATCHED_PRODUCTS:
${JSON.stringify(matched)}

TOOL_DATA:
${options.toolData || "(none)"}

HISTORY:
${options.historyText || "(none)"}

USER: ${options.message}`;

    try {
      const text = await geminiService.generateText(system, userPrompt);
      return { text, suggestions };
    } catch (err) {
      if (geminiService.isQuotaError(err)) {
        return {
          text: this.templateReply(
            options.toolData,
            options.message,
            options.userId,
            true,
            options.fitAssessment,
          ),
          suggestions,
        };
      }
      throw err;
    }
  },

  /**
   * Tạo phản hồi template
   * @param toolData Tool data
   * @param message Message
   * @param userId User ID
   * @param quotaExceeded Quota exceeded
   * @returns string
   */
  templateReply(
    toolData: string,
    message: string,
    userId?: string,
    quotaExceeded = false,
    fitAssessment?: FitAssessment | null,
  ): string {
    if (fitAssessment?.headline) {
      const extra = fitAssessment.detail ? `\n\n${fitAssessment.detail}` : "";
      const tail = quotaExceeded
        ? "\n\n(Hạn mức AI tạm hết — đây là ước lượng tự động của shop.)"
        : "";
      return `${fitAssessment.headline}${extra}${tail}`;
    }
    if (toolData.includes("ORDER_STATUS: Khách chưa đăng nhập")) {
      return "Quý khách vui lòng đăng nhập để shop tra cứu trạng thái đơn hàng nhé.";
    }
    if (toolData.includes("MATCHED_PRODUCTS")) {
      return "Shop đã tìm thấy một số sản phẩm phù hợp — quý khách xem danh sách bên dưới nhé.";
    }
    if (
      toolData.includes("RECENT_ORDERS") ||
      toolData.includes("ORDER_DETAIL")
    ) {
      return "Đây là thông tin đơn hàng của quý khách.";
    }
    if (toolData.includes("FAQ")) {
      const base =
        "Theo chính sách shop: giao 2–5 ngày, thanh toán COD hoặc VNPay, đổi trả trong 7 ngày nếu còn nguyên tem. Bạn cần hỗ trợ thêm phần nào?";
      return quotaExceeded
        ? `${base} (Hạn mức AI tạm hết — quý khách thông cảm cho shop nhé.)`
        : base;
    }
    if (quotaExceeded) {
      return "Hạn mức API AI đã hết tạm thời. Quý khách thông cảm cho shop nhé.";
    }
    return userId
      ? `Cảm ơn quý khách đã nhắn: "${message.slice(0, 80)}". Quý khách có thể hỏi về sản phẩm, phối đồ hoặc chính sách giao hàng.`
      : "Xin chào! Quý khách có thể hỏi về sản phẩm hoặc chính sách shop. Đăng nhập để tra cứu đơn hàng.";
  },
};
