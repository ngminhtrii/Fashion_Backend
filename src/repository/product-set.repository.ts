import { selectList, selectOne, execute } from "../config/sql-mapper";
import type {
  ProductSetItemRecord,
  ProductSetRecord,
} from "../types/product-set.types";
import type {
  CatalogProductImageRow,
  CatalogVariantImageRow,
  ProductSetImageRecord,
  ProductSetImageSourceType,
} from "../types/product-set-image.types";

const NS = "ProductSetMapper";

export const productSetRepository = {
  findActiveById(setId: string) {
    return selectOne<ProductSetRecord>(NS, "findActiveById", { setId });
  },

  findActiveBySlug(slug: string) {
    return selectOne<ProductSetRecord>(NS, "findActiveBySlug", { slug });
  },

  findActiveByName(name: string) {
    return selectOne<{ product_set_id: string }>(NS, "findActiveByName", {
      name,
    });
  },

  async listActive(
    filters: { isActive?: boolean; saleStatus?: string },
    skip: number,
    limit: number,
  ): Promise<[ProductSetRecord[], number]> {
    const param = {
      isActive: filters.isActive ?? null,
      saleStatus: filters.saleStatus ?? null,
      limit,
      offset: skip,
    };
    const [data, countRow] = await Promise.all([
      selectList<ProductSetRecord>(NS, "listActive", param),
      selectOne<{ count: string }>(NS, "countActive", param),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  listByProductId(productId: string) {
    return selectList<ProductSetRecord>(NS, "listByProductId", { productId });
  },

  createSet(param: {
    name: string;
    slug: string;
    description: string | null;
    coverImageUrl: string | null;
    coverImagePublicId: string | null;
    isActive: boolean;
    saleStatus: string;
    displayOrder: number;
  }) {
    return selectOne<ProductSetRecord>(NS, "createSet", param);
  },

  updateSet(param: {
    setId: string;
    name: string;
    slug: string;
    description: string | null;
    coverImageUrl: string | null;
    coverImagePublicId: string | null;
    isActive: boolean;
    saleStatus: string;
    displayOrder: number;
  }) {
    return selectOne<ProductSetRecord>(NS, "updateSet", param);
  },

  updateCover(
    setId: string,
    coverImageUrl: string | null,
    coverImagePublicId: string | null,
  ) {
    return selectOne<ProductSetRecord>(NS, "updateCover", {
      setId,
      coverImageUrl,
      coverImagePublicId,
    });
  },

  softDelete(setId: string, deletedById: string) {
    return selectOne<ProductSetRecord>(NS, "softDelete", {
      setId,
      deletedById,
    });
  },

  toggleStatus(setId: string, isActive: boolean, saleStatus: string) {
    return selectOne<ProductSetRecord>(NS, "toggleStatus", {
      setId,
      isActive,
      saleStatus,
    });
  },

  listItemsBySetId(setId: string) {
    return selectList<ProductSetItemRecord>(NS, "listItemsBySetId", { setId });
  },

  listItemsBySetIds(setIds: string[]) {
    if (!setIds.length) return Promise.resolve([] as ProductSetItemRecord[]);
    return selectList<ProductSetItemRecord>(NS, "listItemsBySetIds", {
      setIds,
    });
  },

  sumPriceRangeBySetIds(setIds: string[]) {
    if (!setIds.length) {
      return Promise.resolve(
        [] as Array<{
          product_set_id: string;
          min_price: number | string;
          max_price: number | string;
        }>,
      );
    }
    return selectList<{
      product_set_id: string;
      min_price: number | string;
      max_price: number | string;
    }>(NS, "sumPriceRangeBySetIds", { setIds });
  },

  listBrandsBySetIds(setIds: string[]) {
    if (!setIds.length) {
      return Promise.resolve(
        [] as Array<{ product_set_id: string; brand_names: string }>,
      );
    }
    return selectList<{ product_set_id: string; brand_names: string }>(
      NS,
      "listBrandsBySetIds",
      { setIds },
    );
  },

  deleteItemsBySetId(setId: string) {
    return execute(NS, "deleteItemsBySetId", { setId });
  },

  insertItem(param: {
    productSetId: string;
    productId: string;
    defaultVariantId: string | null;
    roleLabel: string | null;
    isRequired: boolean;
    displayOrder: number;
  }) {
    return selectOne<ProductSetItemRecord>(NS, "insertItem", param);
  },

  listImagesBySetId(setId: string) {
    return selectList<ProductSetImageRecord>(NS, "listImagesBySetId", {
      setId,
    });
  },

  findImageById(setId: string, imageId: string) {
    return selectOne<ProductSetImageRecord>(NS, "findImageById", {
      setId,
      imageId,
    });
  },

  findLastUploadOrder(setId: string) {
    return selectOne<{ display_order: number }>(NS, "findLastUploadOrder", {
      setId,
    });
  },

  insertImage(param: {
    productSetId: string;
    sourceType: ProductSetImageSourceType;
    url: string | null;
    publicId: string | null;
    productId: string | null;
    productImageId: string | null;
    variantImageId: string | null;
    isVisible: boolean;
    displayOrder: number;
  }) {
    return selectOne<ProductSetImageRecord>(NS, "insertImage", param);
  },

  updateImageVisibility(setId: string, imageId: string, isVisible: boolean) {
    return selectOne<ProductSetImageRecord>(NS, "updateImageVisibility", {
      setId,
      imageId,
      isVisible,
    });
  },

  deleteImageById(setId: string, imageId: string) {
    return execute(NS, "deleteImageById", { setId, imageId });
  },

  async deleteOrphanLinkedImages(setId: string, productIds: string[]) {
    if (!productIds.length) {
      return execute(NS, "deleteAllLinkedProductImages", { setId });
    }
    return execute(NS, "deleteOrphanProductImages", { setId, productIds });
  },

  listCatalogProductImages(productIds: string[]) {
    if (!productIds.length) return Promise.resolve([] as CatalogProductImageRow[]);
    return selectList<CatalogProductImageRow>(NS, "listCatalogProductImages", {
      productIds,
    });
  },

  listCatalogVariantImages(productIds: string[]) {
    if (!productIds.length) return Promise.resolve([] as CatalogVariantImageRow[]);
    return selectList<CatalogVariantImageRow>(NS, "listCatalogVariantImages", {
      productIds,
    });
  },
};
