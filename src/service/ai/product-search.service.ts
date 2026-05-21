import { ExtractedIntent } from "../../types/ai/intent.types";
import {
  ProductSearchFilters,
  SearchRankingResult,
} from "../../types/ai/product-search.types";
import { productSearchRepository } from "../../repository/product-search.repository";
import { queryNormalizerService } from "./query-normalizer.service";
import { isFullTextQueryValid } from "../../common/utils/product-fulltext.util";

const DEFAULT_LIMIT = 8;

const isRetrievalIntent = (intent: ExtractedIntent["intent"]): boolean =>
  intent === "product_search" || intent === "outfit_recommendation";

export const productSearchService = {
  /**
   * Xây dựng các bộ lọc cho tìm kiếm sản phẩm
   * @param intent Intent
   * @returns Các bộ lọc
   */
  async buildFilters(intent: ExtractedIntent): Promise<ProductSearchFilters> {
    let categoryId: string | undefined;
    if (intent.categorySlug) {
      categoryId = await productSearchRepository.resolveCategoryIdBySlug(
        intent.categorySlug,
      );
    }

    return {
      categoryId,
      gender: intent.gender,
      styles: intent.styles,
      occasions: intent.occasions,
      colors: intent.colors,
      fits: intent.fits,
      seasons: intent.seasons,
      keywords: intent.keywords,
    };
  },

  /**
   * Tìm kiếm sản phẩm
   * @param intent Intent
   * @param limit Số lượng sản phẩm
   * @returns Kết quả tìm kiếm
   */
  async search(
    intent: ExtractedIntent,
    limit = DEFAULT_LIMIT,
  ): Promise<SearchRankingResult> {
    if (!isRetrievalIntent(intent.intent)) {
      return {
        products: [],
        metadataMatchCount: 0,
        fullTextMatchCount: 0,
        usedFallback: false,
      };
    }

    const filters = await this.buildFilters(intent);
    const keywordVariants = queryNormalizerService
      .buildSearchVariants(filters.keywords)
      .filter(isFullTextQueryValid);

    const metadataHits = await productSearchRepository.searchByMetadata(
      filters,
      limit,
    );
    const metadataIds = metadataHits.map((p) => p.id);

    let textHits: Awaited<
      ReturnType<typeof productSearchRepository.searchByFullText>
    > = [];
    for (const variant of keywordVariants) {
      textHits = await productSearchRepository.searchByFullText(
        variant,
        limit,
        metadataIds,
      );
      if (textHits.length) break;
    }

    let products = productSearchRepository.mergeRankedResults(
      metadataHits,
      textHits,
      limit,
    );

    let usedFallback = false;

    if (!products.length && keywordVariants.length) {
      usedFallback = true;

      for (const variant of keywordVariants) {
        const termHits = await productSearchRepository.searchByTermMatch(
          variant,
          limit,
        );
        if (termHits.length) {
          products = termHits;
          break;
        }
      }
    }

    return {
      products,
      metadataMatchCount: metadataHits.length,
      fullTextMatchCount: textHits.length,
      usedFallback,
    };
  },
};
