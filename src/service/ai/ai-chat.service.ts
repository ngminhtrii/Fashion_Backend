import { CHAT_MESSAGE_ROLE } from "../../common/constants/chat.constants";
import { v4 as uuidv4 } from "uuid";
import { aiRepository } from "../../repository/ai.repository";
import { AI_STORE_FAQ } from "../../common/constants/ai-faq";
import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../../common/constants/error-messages.vi";
import { SuccessMessages } from "../../common/constants/success-messages.vi";
import {
  createChatSessionSchema,
  chatMessageSchema,
  chatSessionParamsSchema,
  chatHistoryQuerySchema,
} from "../../middleware/validate/ai.validate";
import { intentExtractorService } from "./intent-extractor.service";
import { productSearchService } from "./product-search.service";
import { aiResponseService } from "./ai-response.service";
import {
  toChatProductCards,
  toChatProductSummary,
} from "../../mapper/ai-product.mapper";
import { ExtractedIntent } from "../../types/ai/intent.types";
import {
  productConsultationService,
  type ChatPageContext,
} from "./product-consultation.service";
import type { FitAssessment } from "../../common/utils/size-fit.util";

const CHAT_HISTORY_LIMIT = 12;

export type ChatSessionPayload = {
  sessionId: string;
  guestId?: string;
};

export type ChatReply = {
  sessionId: string;
  reply: string;
  suggestions?: string[];
  products?: { id: string; name: string; slug: string }[];
};

export const aiChatService = {
  async createSessionFromBody(body: unknown, userId?: string) {
    const parsed = createChatSessionSchema.parse(body ?? {});
    const data = await this.createSession(userId, parsed.guestId);
    return {
      data,
      message: SuccessMessages.AI_CHAT_SESSION_CREATED,
      statusCode: 201,
    };
  },

  async sendMessageFromBody(body: unknown, userId?: string) {
    const parsed = chatMessageSchema.parse(body);
    const data = await this.sendMessage({
      sessionId: parsed.sessionId,
      message: parsed.message,
      userId,
      guestId: parsed.guestId,
      pageContext: parsed.pageContext,
    });
    return { data, message: SuccessMessages.AI_CHAT_REPLY_GENERATED };
  },

  async getSessionMessagesFromRequest(
    params: unknown,
    query: unknown,
    userId?: string,
  ) {
    const { sessionId } = chatSessionParamsSchema.parse(params);
    const { guestId } = chatHistoryQuerySchema.parse(query);
    const data = await this.getSessionMessages(sessionId, userId, guestId);
    return { data, message: SuccessMessages.AI_CHAT_HISTORY_RETRIEVED };
  },

  async createSession(
    userId?: string,
    guestId?: string,
  ): Promise<ChatSessionPayload> {
    const resolvedGuestId = userId ? undefined : guestId?.trim() || uuidv4();
    const session = await aiRepository.createChatSession({
      userId,
      guestId: resolvedGuestId,
    });
    await aiRepository.createChatMessage({
      sessionId: session.id,
      role: CHAT_MESSAGE_ROLE.SYSTEM,
      content: "Fashion store assistant session started.",
    });
    return { sessionId: session.id, guestId: resolvedGuestId };
  },

  async sendMessage(options: {
    sessionId: string;
    message: string;
    userId?: string;
    guestId?: string;
    pageContext?: ChatPageContext;
  }): Promise<ChatReply> {
    const message = options.message.trim();
    if (!message) throw new AppError(ErrorMessages.CHAT_MESSAGE_REQUIRED, 400);

    const session = await this.resolveSession(
      options.sessionId,
      options.userId,
      options.guestId,
    );

    await aiRepository.createChatMessage({
      sessionId: session.id,
      role: CHAT_MESSAGE_ROLE.USER,
      content: message,
    });

    const history = await aiRepository.getRecentMessages(
      session.id,
      CHAT_HISTORY_LIMIT,
    );
    const historyText = history
      .reverse()
      .filter((m) => m.role !== CHAT_MESSAGE_ROLE.SYSTEM)
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");

    const { intent, source: intentSource } =
      await intentExtractorService.extract(message);
    const toolContext = await this.buildToolContext(
      intent,
      message,
      options.userId,
      options.pageContext,
    );
    const reply = await aiResponseService.generateChatReply({
      message,
      historyText,
      intent,
      toolData: toolContext.text,
      products: toolContext.searchResult?.products ?? [],
      userId: options.userId,
      fitAssessment: toolContext.fitAssessment,
    });

    await aiRepository.createChatMessage({
      sessionId: session.id,
      role: CHAT_MESSAGE_ROLE.ASSISTANT,
      content: reply.text,
      metadata: {
        intent: intent.intent,
        intentSource,
        search: toolContext.searchMeta,
        ...toolContext.metadata,
      },
    });
    await aiRepository.touchChatSession(session.id);

    return {
      sessionId: session.id,
      reply: reply.text,
      suggestions: reply.suggestions,
      products: toolContext.products,
    };
  },

  async getSessionMessages(
    sessionId: string,
    userId?: string,
    guestId?: string,
  ) {
    const session = await this.resolveSession(sessionId, userId, guestId);
    const messages = await aiRepository.getRecentMessages(session.id, 50);
    return {
      sessionId: session.id,
      messages: messages
        .reverse()
        .filter((m) => m.role !== CHAT_MESSAGE_ROLE.SYSTEM)
        .map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
        })),
    };
  },

  async resolveSession(sessionId: string, userId?: string, guestId?: string) {
    if (userId) {
      const session = await aiRepository.findChatSessionForOwner(
        sessionId,
        userId,
        undefined,
      );
      if (!session) throw new AppError(ErrorMessages.CHAT_SESSION_NOT_FOUND, 404);
      return session;
    }
    if (!guestId?.trim())
      throw new AppError(ErrorMessages.CHAT_GUEST_ID_REQUIRED, 400);
    const session = await aiRepository.findChatSessionForOwner(
      sessionId,
      undefined,
      guestId.trim(),
    );
    if (!session) throw new AppError(ErrorMessages.CHAT_SESSION_NOT_FOUND, 404);
    return session;
  },

  async buildToolContext(
    intent: ExtractedIntent,
    userMessage: string,
    userId?: string,
    pageContext?: ChatPageContext,
  ) {
    const parts: string[] = [];
    const metadata: Record<string, unknown> = { intent: intent.intent };
    let products: ChatReply["products"];
    let searchResult:
      | Awaited<ReturnType<typeof productSearchService.search>>
      | undefined;
    let searchMeta: Record<string, unknown> | undefined;
    let fitAssessment: FitAssessment | null | undefined;

    const shouldLoadProduct =
      Boolean(pageContext?.productId) && intent.intent !== "order_status";

    if (shouldLoadProduct && pageContext) {
      const consultation = await productConsultationService.loadForChat(
        pageContext,
        userMessage,
      );
      if (consultation) {
        parts.push(`PRODUCT_ON_PAGE:\n${JSON.stringify(consultation.product)}`);
        metadata.productId = consultation.product.id;
        if (consultation.fitAssessment) {
          fitAssessment = consultation.fitAssessment;
          parts.push(
            `FIT_ASSESSMENT:\n${JSON.stringify(consultation.fitAssessment)}`,
          );
        }
        products = [
          {
            id: consultation.product.id,
            name: consultation.product.name,
            slug: consultation.product.slug,
          },
        ];
      }
    }

    if (intent.intent === "support") {
      parts.push(`FAQ:\n${AI_STORE_FAQ}`);
    }

    if (
      intent.intent === "product_search" ||
      intent.intent === "outfit_recommendation"
    ) {
      searchResult = await productSearchService.search(intent, 8);
      products = toChatProductCards(searchResult.products);
      parts.push(
        `MATCHED_PRODUCTS:\n${JSON.stringify(
          searchResult.products.map(toChatProductSummary),
        )}`,
      );
      searchMeta = {
        metadataMatchCount: searchResult.metadataMatchCount,
        fullTextMatchCount: searchResult.fullTextMatchCount,
        usedFallback: searchResult.usedFallback,
        keywords: intent.keywords,
      };
      metadata.keywords = intent.keywords;
    }

    if (intent.intent === "order_status") {
      if (!userId) {
        parts.push(
          "ORDER_STATUS: Khách chưa đăng nhập — yêu cầu đăng nhập để tra cứu đơn.",
        );
      } else if (intent.orderId?.trim()) {
        const order = await aiRepository.findUserOrderById(
          userId,
          intent.orderId.trim(),
        );
        parts.push(
          `ORDER_DETAIL:\n${JSON.stringify(order ?? { error: "not_found" })}`,
        );
        metadata.orderId = intent.orderId;
      } else {
        const orders = await aiRepository.findUserOrdersSummary(userId, 5);
        parts.push(`RECENT_ORDERS:\n${JSON.stringify(orders)}`);
      }
    }

    return {
      text: parts.join("\n\n"),
      metadata,
      products,
      searchResult,
      searchMeta,
      fitAssessment,
    };
  },
};
