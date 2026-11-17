import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../../common/constants/error-messages.vi";
import { SuccessMessages } from "../../common/constants/success-messages.vi";
import { isSellingStatus } from "../../common/constants/product-set.constants";
import {
  toProductSetDetail,
  toProductSetSummary,
} from "../../mapper/product-set.mapper";
import { productSetRepository } from "../../repository/product-set.repository";
import {
  brandNamesBySetIds,
  countItemsBySetIds,
  loadSetItemDetails,
  priceRangesBySetIds,
} from "./product-set-items.helper";
import { productSetImageService } from "./product-set-image.service";

export const productSetQueryService = {
  async listSets(
    filters: { isActive?: boolean; saleStatus?: string },
    pagination: { skip: number; limit: number },
  ) {
    const [rows, total] = await productSetRepository.listActive(
      filters,
      pagination.skip,
      pagination.limit,
    );
    const setIds = rows.map((row) => row.product_set_id);
    const [counts, prices, brands] = await Promise.all([
      countItemsBySetIds(setIds),
      priceRangesBySetIds(setIds),
      brandNamesBySetIds(setIds),
    ]);

    return {
      data: rows.map((row) =>
        toProductSetSummary(
          row,
          counts.get(row.product_set_id) ?? 0,
          prices.get(row.product_set_id) ?? { min: 0, max: 0 },
          brands.get(row.product_set_id) ?? "",
        ),
      ),
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  async getById(setId: string) {
    const row = await productSetRepository.findActiveById(setId);
    if (!row) {
      throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);
    }
    const [items, images] = await Promise.all([
      loadSetItemDetails(setId),
      productSetImageService.loadImagesForSet(setId),
    ]);
    return {
      data: toProductSetDetail(row, items, images),
      message: SuccessMessages.PRODUCT_SET_RETRIEVED,
      statusCode: 200,
    };
  },

  async getBySlug(slug: string, options?: { requireActive?: boolean }) {
    const row = await productSetRepository.findActiveBySlug(slug);
    if (!row) {
      throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);
    }
    if (
      options?.requireActive !== false &&
      !isSellingStatus(row.sale_status ?? (row.is_active ? "selling" : "paused"))
    ) {
      throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);
    }
    const [items, images] = await Promise.all([
      loadSetItemDetails(row.product_set_id),
      productSetImageService.loadImagesForSet(row.product_set_id, {
        visibleOnly: true,
      }),
    ]);
    return {
      data: toProductSetDetail(row, items, images),
      message: SuccessMessages.PRODUCT_SET_RETRIEVED,
      statusCode: 200,
    };
  },

  async listByProductId(productId: string) {
    const rows = await productSetRepository.listByProductId(productId);
    const setIds = rows.map((row) => row.product_set_id);
    const [counts, prices, brands] = await Promise.all([
      countItemsBySetIds(setIds),
      priceRangesBySetIds(setIds),
      brandNamesBySetIds(setIds),
    ]);

    return {
      data: rows.map((row) =>
        toProductSetSummary(
          row,
          counts.get(row.product_set_id) ?? 0,
          prices.get(row.product_set_id) ?? { min: 0, max: 0 },
          brands.get(row.product_set_id) ?? "",
        ),
      ),
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },
};
