import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../../common/constants/error-messages.vi";
import { productRepository } from "../../repository/product.repository";
import { productSetRepository } from "../../repository/product-set.repository";
import {
  toProductSetItemDetail,
} from "../../mapper/product-set.mapper";
import type {
  ProductSetItemDetail,
  ProductSetItemInput,
  ProductSetItemRecord,
} from "../../types/product-set.types";

/**
 * Validate item list: unique products, product exists, default variant belongs to product.
 */
export const assertValidSetItems = async (
  items: ProductSetItemInput[],
): Promise<void> => {
  const productIds = items.map((item) => item.productId);
  const uniqueIds = new Set(productIds);
  if (uniqueIds.size !== productIds.length) {
    throw new AppError(ErrorMessages.PRODUCT_SET_DUPLICATE_PRODUCT, 400);
  }

  for (const item of items) {
    const product = await productRepository.findById(item.productId);
    if (!product) {
      throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);
    }

    if (item.defaultVariantId) {
      const variant = product.variants?.find(
        (v) => v.id === item.defaultVariantId,
      );
      if (!variant) {
        throw new AppError(ErrorMessages.PRODUCT_SET_VARIANT_MISMATCH, 400);
      }
    }
  }
};

/**
 * Replace all items of a set (delete then insert).
 */
export const replaceSetItems = async (
  setId: string,
  items: ProductSetItemInput[],
): Promise<ProductSetItemRecord[]> => {
  await productSetRepository.deleteItemsBySetId(setId);

  const created: ProductSetItemRecord[] = [];
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const row = await productSetRepository.insertItem({
      productSetId: setId,
      productId: item.productId,
      defaultVariantId: item.defaultVariantId ?? null,
      roleLabel: item.roleLabel ?? null,
      isRequired: item.isRequired ?? true,
      displayOrder: item.displayOrder ?? index,
    });
    if (row) created.push(row);
  }
  return created;
};

/**
 * Load set items with full product detail (variants / sizes / images).
 */
export const loadSetItemDetails = async (
  setId: string,
): Promise<ProductSetItemDetail[]> => {
  const rows = await productSetRepository.listItemsBySetId(setId);
  const details: ProductSetItemDetail[] = [];

  for (const row of rows) {
    const product = await productRepository.findById(row.product_id);
    details.push(toProductSetItemDetail(row, product));
  }

  return details;
};

/**
 * Count items per set id (for list cards).
 */
export const countItemsBySetIds = async (
  setIds: string[],
): Promise<Map<string, number>> => {
  const rows = await productSetRepository.listItemsBySetIds(setIds);
  const map = new Map<string, number>();
  for (const row of rows) {
    map.set(row.product_set_id, (map.get(row.product_set_id) ?? 0) + 1);
  }
  return map;
};

/**
 * Khoảng giá (tổng min/max) theo từng set id.
 */
export const priceRangesBySetIds = async (
  setIds: string[],
): Promise<Map<string, { min: number; max: number }>> => {
  const rows = await productSetRepository.sumPriceRangeBySetIds(setIds);
  const map = new Map<string, { min: number; max: number }>();
  for (const row of rows) {
    const min = Number(row.min_price) || 0;
    const max = Number(row.max_price) || min;
    map.set(row.product_set_id, { min, max });
  }
  return map;
};

/**
 * Thương hiệu gộp theo từng set id.
 */
export const brandNamesBySetIds = async (
  setIds: string[],
): Promise<Map<string, string>> => {
  const rows = await productSetRepository.listBrandsBySetIds(setIds);
  const map = new Map<string, string>();
  for (const row of rows) {
    map.set(row.product_set_id, row.brand_names || "");
  }
  return map;
};
