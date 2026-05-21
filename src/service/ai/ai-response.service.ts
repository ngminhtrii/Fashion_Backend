import { geminiService } from "./gemini.service";
import { ExtractedIntent } from "../../types/ai/intent.types";
import { AIRecommendationResponse } from "../../types/ai/product-search.types";
import { toChatProductSummary } from "../../mapper/ai-product.mapper";
import { ProductSearchHit } from "../../types/ai/product-search.types";
import { buildChatResponseSystemPrompt } from "./prompt/chat-response.prompt";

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
  }): Promise<AIRecommendationResponse> {
    const suggestions = [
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
        console.warn("[AI Response] Gemini quota — template reply");
        return {
          text: this.templateReply(
            options.toolData,
            options.message,
            options.userId,
            true,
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
  ): string {
    if (toolData.includes("ORDER_STATUS: Khách chưa đăng nhập")) {
      return "Bạn vui lòng đăng nhập để mình tra cứu trạng thái đơn hàng nhé.";
    }
    if (toolData.includes("MATCHED_PRODUCTS")) {
      return "Mình đã tìm thấy một số sản phẩm phù hợp — bạn xem danh sách bên dưới nhé.";
    }
    if (
      toolData.includes("RECENT_ORDERS") ||
      toolData.includes("ORDER_DETAIL")
    ) {
      return "Đây là thông tin đơn hàng của bạn (xem chi tiết trong tài khoản).";
    }
    if (toolData.includes("FAQ")) {
      const base =
        "Theo chính sách shop: giao 2–5 ngày, COD hoặc VNPay, đổi trả trong 7 ngày nếu còn nguyên tem. Bạn cần hỗ trợ thêm phần nào?";
      return quotaExceeded
        ? `${base} (Hạn mức Gemini tạm hết — shop vẫn trả lời theo dữ liệu có sẵn.)`
        : base;
    }
    if (quotaExceeded) {
      return "Hạn mức API Gemini đã hết tạm thời. Bạn vẫn có thể tìm sản phẩm và xem chính sách; thử lại sau hoặc liên hệ shop nếu cần hỗ trợ thêm.";
    }
    return userId
      ? `Cảm ơn bạn đã nhắn: "${message.slice(0, 80)}". Bạn có thể hỏi về sản phẩm, phối đồ hoặc chính sách giao hàng.`
      : "Xin chào! Bạn có thể hỏi về sản phẩm hoặc chính sách shop. Đăng nhập để tra cứu đơn hàng.";
  },
};
