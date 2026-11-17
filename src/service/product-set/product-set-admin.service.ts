import { SLUG_MODEL } from "../../common/constants/slug.constants";
import {
  isSellingStatus,
  PRODUCT_SET_SALE_STATUS,
  type ProductSetSaleStatus,
} from "../../common/constants/product-set.constants";
import { createSlug, generateSlugFromName } from "../../common/utils/slug";
import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../../common/constants/error-messages.vi";
import { SuccessMessages } from "../../common/constants/success-messages.vi";
import type {
  CreateProductSetBody,
  UpdateProductSetBody,
} from "../../dto/product-set/product-set.schemas";
import { toProductSetDetail } from "../../mapper/product-set.mapper";
import { productSetRepository } from "../../repository/product-set.repository";
import {
  assertValidSetItems,
  loadSetItemDetails,
  replaceSetItems,
} from "./product-set-items.helper";
import { productSetImageService } from "./product-set-image.service";

const buildDetail = async (setId: string) => {
  const row = await productSetRepository.findActiveById(setId);
  if (!row) throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);
  const [items, images] = await Promise.all([
    loadSetItemDetails(setId),
    productSetImageService.loadImagesForSet(setId),
  ]);
  return toProductSetDetail(row, items, images);
};

const resolveIsActive = (saleStatus: ProductSetSaleStatus) =>
  isSellingStatus(saleStatus);

export const productSetAdminService = {
  async createSet(payload: CreateProductSetBody) {
    if (await productSetRepository.findActiveByName(payload.name)) {
      throw new AppError(ErrorMessages.PRODUCT_SET_NAME_DUPLICATED, 409);
    }

    await assertValidSetItems(payload.items);

    const slug = await generateSlugFromName(
      payload.name,
      SLUG_MODEL.PRODUCT_SET,
    );

    const saleStatus =
      payload.saleStatus ?? PRODUCT_SET_SALE_STATUS.SELLING;

    const created = await productSetRepository.createSet({
      name: payload.name,
      slug,
      description: payload.description ?? null,
      coverImageUrl: null,
      coverImagePublicId: null,
      isActive: resolveIsActive(saleStatus),
      saleStatus,
      displayOrder: payload.displayOrder ?? 0,
    });

    if (!created) {
      throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 500);
    }

    await replaceSetItems(created.product_set_id, payload.items);
    await productSetImageService.syncLinkedImagesFromProducts(
      created.product_set_id,
    );

    return {
      data: await buildDetail(created.product_set_id),
      message: SuccessMessages.PRODUCT_SET_CREATED,
      statusCode: 201,
    };
  },

  async updateSet(setId: string, payload: UpdateProductSetBody) {
    const existing = await productSetRepository.findActiveById(setId);
    if (!existing) {
      throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);
    }

    if (payload.name && payload.name !== existing.name) {
      const duplicated = await productSetRepository.findActiveByName(
        payload.name,
      );
      if (duplicated && duplicated.product_set_id !== setId) {
        throw new AppError(ErrorMessages.PRODUCT_SET_NAME_DUPLICATED, 409);
      }
    }

    if (payload.items) {
      await assertValidSetItems(payload.items);
    }

    const nextName = payload.name ?? existing.name;
    let nextSlug = existing.slug;
    if (payload.name && payload.name !== existing.name) {
      const candidate = createSlug(payload.name.trim());
      nextSlug =
        candidate === existing.slug
          ? existing.slug
          : await generateSlugFromName(payload.name, SLUG_MODEL.PRODUCT_SET);
    }

    const saleStatus =
      payload.saleStatus ??
      existing.sale_status ??
      PRODUCT_SET_SALE_STATUS.SELLING;

    const updated = await productSetRepository.updateSet({
      setId,
      name: nextName,
      slug: nextSlug,
      description:
        payload.description !== undefined
          ? payload.description
          : existing.description,
      coverImageUrl: existing.cover_image_url,
      coverImagePublicId: existing.cover_image_public_id ?? null,
      isActive: resolveIsActive(saleStatus),
      saleStatus,
      displayOrder:
        payload.displayOrder !== undefined
          ? payload.displayOrder
          : existing.display_order,
    });

    if (!updated) {
      throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);
    }

    if (payload.items) {
      await replaceSetItems(setId, payload.items);
      await productSetImageService.syncLinkedImagesFromProducts(setId);
    }

    return {
      data: await buildDetail(setId),
      message: SuccessMessages.PRODUCT_SET_UPDATED,
      statusCode: 200,
    };
  },

  async deleteSet(setId: string, deletedById: string) {
    const deleted = await productSetRepository.softDelete(setId, deletedById);
    if (!deleted) {
      throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);
    }
    return {
      data: null,
      message: SuccessMessages.PRODUCT_SET_DELETED,
      statusCode: 200,
    };
  },

  async toggleStatus(setId: string, saleStatus: ProductSetSaleStatus) {
    const updated = await productSetRepository.toggleStatus(
      setId,
      resolveIsActive(saleStatus),
      saleStatus,
    );
    if (!updated) {
      throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);
    }
    return {
      data: await buildDetail(setId),
      message: SuccessMessages.PRODUCT_SET_STATUS_UPDATED,
      statusCode: 200,
    };
  },
};
