import { SuccessMessages } from "../../common/constants/success-messages.vi";
import { recommendationBodySchema } from "../../middleware/validate/ai.validate";
import { recommendationOutputSchema } from "../../dto/ai/ai-output.schemas";
import { aiRepository } from "../../repository/ai.repository";
import { productMapper } from "../../mapper/product.mapper";
import { productStockService } from "../product/product-stock.service";
import { geminiService } from "./gemini.service";
import {
  pickValidProductIds,
  sanitizeRecommendationReason,
} from "../../common/utils/ai-parse.util";
import {
  toCatalogItems,
  sortProductsByIdOrder,
  CatalogItemForAi,
} from "../../common/utils/ai-catalog.util";
import type { VariantForSummary } from "../../types/product.types";
import type { ProductSearchHit } from "../../types/ai/product-search.types";

const DEFAULT_LIMIT = 8;
const MAX_LIMIT = 12;

export type RecommendationResult = {
  products: ReturnType<typeof mapProductForResponse>[];
  reason: string;
  source: "ai" | "fallback";
};

const mapProductForResponse = (product: Pick<ProductSearchHit, "id" | "name" | "slug" | "rating" | "category" | "brand" | "variants">) => {
  const variantsForSummary: VariantForSummary[] = product.variants.map((v) => ({
    isActive: true, deletedAt: null,
    price: v.price, percentDiscount: v.percentDiscount,
    color: { id: "", name: "" }, sizes: [],
  }));
  return productMapper.withSummary(product, productStockService.computeVariantSummary(variantsForSummary));
};

const DEFAULT_REASON = "Gợi ý dựa trên sở thích và sản phẩm bạn đang xem.";

const formatReasonForDisplay = (reason?: string): string => {
  const trimmed = reason?.trim();
  if (!trimmed) return DEFAULT_REASON;
  const cleaned = sanitizeRecommendationReason(trimmed);
  return cleaned || DEFAULT_REASON;
};

const resolveProductNames = async (productIds: string[]): Promise<string> => {
  if (!productIds.length) return "";
  const products = await aiRepository.findProductsByIds(productIds.slice(0, 5));
  const nameById = new Map(products.map((p) => [p.id, p.name]));
  return productIds
    .slice(0, 5)
    .map((id) => nameById.get(id))
    .filter((name): name is string => Boolean(name))
    .join(", ");
};

export const aiRecommendationService = {
  /**
   * Lấy gợi ý từ body
   * @param body Body
   * @param userId User ID
   * @returns Promise<{ data: RecommendationResult; message: string }>
   */
  async getRecommendationsFromBody(body: unknown, userId?: string) {
    const parsed = recommendationBodySchema.parse(body ?? {});
    const data = await this.getRecommendations({
      userId,
      productId: parsed.productId,
      limit: parsed.limit,
    });
    return { data, message: SuccessMessages.AI_RECOMMENDATIONS_GENERATED };
  },

  /**
   * Lấy gợi ý
   * @param options Options
   * @returns Promise<RecommendationResult>
   */
  async getRecommendations(options: {
    userId?: string;
    productId?: string;
    limit?: number;
  }): Promise<RecommendationResult> {
    const limit = Math.min(
      Math.max(options.limit ?? DEFAULT_LIMIT, 1),
      MAX_LIMIT,
    );
    const excludeIds = options.productId ? [options.productId] : [];

    let categoryIds: string[] = [];
    let brandIds: string[] = [];
    let contextNote = "";

    if (options.userId) {
      const ctx = await aiRepository.getUserContext(options.userId);
      categoryIds = ctx.categoryIds;
      brandIds = ctx.brandIds;
      if (ctx.recentOrderProductIds.length) {
        const purchased = await resolveProductNames(ctx.recentOrderProductIds);
        if (purchased) contextNote += `Đã mua gần đây: ${purchased}. `;
      }
      if (ctx.wishlistProductIds.length) {
        const wishlist = await resolveProductNames(ctx.wishlistProductIds);
        if (wishlist) contextNote += `Yêu thích: ${wishlist}. `;
      }
    }

    if (options.productId) {
      const current = await aiRepository.findActiveProductMeta(
        options.productId,
      );
      if (current) {
        categoryIds = [...new Set([...categoryIds, current.categoryId])];
        brandIds = [...new Set([...brandIds, current.brandId])];
        contextNote += `Đang xem: ${current.name} (${current.category.name}, ${current.brand.name}). `;
      }
    }

    const candidates = await aiRepository.findCandidateProducts({
      excludeProductIds: excludeIds,
      categoryIds: categoryIds.length ? categoryIds : undefined,
      brandIds: brandIds.length ? brandIds : undefined,
      limit: 40,
    });

    if (!candidates.length) {
      return {
        products: [],
        reason: "Hiện chưa có sản phẩm phù hợp để gợi ý.",
        source: "fallback",
      };
    }

    const allowedIds = new Set(candidates.map((c) => c.id));
    const catalog = toCatalogItems(candidates);

    if (geminiService.isAvailable()) {
      try {
        const picked = await this.pickWithGemini(catalog, limit, contextNote);
        const validIds = pickValidProductIds(
          picked.productIds,
          allowedIds,
          limit,
        );
        if (validIds.length) {
          const ordered = await aiRepository.findProductsByIds(validIds);
          return {
            products: sortProductsByIdOrder(ordered, validIds).map(
              mapProductForResponse,
            ),
            reason: formatReasonForDisplay(picked.reason),
            source: "ai",
          };
        }
      } catch (err) {
        const fallbackIds = candidates.slice(0, limit).map((c) => c.id);
        const ordered = await aiRepository.findProductsByIds(fallbackIds);
        return {
          products: sortProductsByIdOrder(ordered, fallbackIds).map(
            mapProductForResponse,
          ),
          reason: geminiService.isQuotaError(err)
            ? "Gợi ý theo sản phẩm bán chạy."
            : geminiService.isAvailable()
              ? "Gợi ý theo sản phẩm bán chạy và đánh giá cao."
              : "Gợi ý theo sản phẩm phổ biến.",
          source: "fallback",
        };
      }
    }

    const fallbackIds = candidates.slice(0, limit).map((c) => c.id);
    const ordered = await aiRepository.findProductsByIds(fallbackIds);
    return {
      products: sortProductsByIdOrder(ordered, fallbackIds).map(
        mapProductForResponse,
      ),
      reason: geminiService.isAvailable()
        ? "Gợi ý theo sản phẩm bán chạy và đánh giá cao."
        : "Gợi ý theo sản phẩm phổ biến.",
      source: "fallback",
    };
  },

  /**
   * Chọn sản phẩm với Gemini
   * @param catalog Catalog
   * @param limit Limit
   * @param contextNote Context note
   * @returns Promise<{ productIds: string[]; reason?: string }>
   */
  async pickWithGemini(
    catalog: CatalogItemForAi[],
    limit: number,
    contextNote: string,
  ): Promise<{ productIds: string[]; reason?: string }> {
    const system = `Bạn là trợ lý gợi ý thời trang cho cửa hàng online Việt Nam.
Chỉ chọn productId có trong danh sách CATALOG. Không bịa ID.
Trả JSON: {"productIds":["..."], "reason":"..."} với tối đa ${limit} id, ưu tiên còn hàng (inStock=true).`;

    const userPrompt = `CONTEXT: ${contextNote || "Khách mới, không có lịch sử."}

CATALOG:
${JSON.stringify(catalog)}

Chọn ${limit} sản phẩm phù hợp nhất.`;

    const parsed = await geminiService.generateJson<unknown>(
      system,
      userPrompt,
    );
    return recommendationOutputSchema.parse(parsed);
  },
};
