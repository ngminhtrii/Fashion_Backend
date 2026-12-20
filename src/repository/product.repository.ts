import { pool } from "../config/database";
import { selectOne, selectList, execute } from "../config/sql-mapper";
import { attachReviewImages } from "./review-image.repository";
import type {
  ProductEntity,
  ProductImageEntity,
  ColorEntity,
  VariantImageEntity,
} from "../types/entities";
import type { ProductListItem, ProductDetail, ProductStockDetail, ProductPagination } from "../types/product.types";

type ProductRow = ProductEntity & {
  catId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  categoryType: string | null;
  brandId2: string | null;
  brandName: string | null;
  brandSlug: string | null;
  brandLogoUrl: string | null;
};

type VariantRow = {
  id: string;
  productId: string;
  colorId: string;
  price: string;
  costPrice: string;
  percentDiscount: number;
  isActive: boolean;
  deletedAt: Date | null;
  deletedById: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type VariantSizeRow = {
  id: string;
  variantId: string;
  sizeId: string;
  quantity: number;
  sku: string | null;
  isSizeAvailable: boolean;
  sizeValue: number;
  sizeDescription: string | null;
  sizeType: string;
};

type ProductReviewRow = {
  id: string;
  userId: string;
  productId: string;
  orderItemId: string | null;
  rating: number | string;
  content: string | null;
  numberOfLikes: number | string | null;
  isActive: boolean;
  deletedAt: Date | null;
  deletedById: string | null;
  createdAt: Date;
  updatedAt: Date;
  userName: string | null;
  userAvatarUrl: string | null;
  orderItemProductName: string | null;
  orderItemImage: string | null;
};

function mapPublicReview(row: ProductReviewRow) {
  return {
    id: row.id,
    user: {
      id: row.userId,
      name: row.userName ?? "Khách hàng",
      avatar: row.userAvatarUrl
        ? { url: row.userAvatarUrl, publicId: "" }
        : undefined,
    },
    product: {
      id: row.productId,
      name: row.orderItemProductName ?? "",
      slug: "",
      images: row.orderItemImage
        ? [{ url: row.orderItemImage, publicId: "", isMain: true }]
        : undefined,
    },
    orderItem: row.orderItemId ?? "",
    rating: Number(row.rating),
    content: row.content ?? "",
    numberOfLikes: Number(row.numberOfLikes ?? 0),
    isActive: row.isActive,
    deletedAt: row.deletedAt,
    deletedBy: row.deletedById,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** Undo backslashes already stored by older MySQL-style escapes, e.g. 100\% -> 100%. */
function restoreStoredText(value: string): string {
  let current = value;
  for (let i = 0; i < 5; i += 1) {
    const next = current
      .replace(/\\\\/g, "\\")
      .replace(/\\%/g, "%")
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\"/g, '"')
      .replace(/\\'/g, "'");
    if (next === current) break;
    current = next;
  }
  return current;
}

function buildProductWithRelations(
  row: ProductRow,
  images: ProductImageEntity[],
  variants: VariantRow[],
  colorMap: Map<string, ColorEntity>,
  variantImages: Map<string, VariantImageEntity[]>,
  variantSizes: Map<string, VariantSizeRow[]>,
): ProductListItem {
  const productImages = images.filter((img) => img.productId === row.id);
  const productVariants = variants
    .filter((v) => v.productId === row.id)
    .map((v) => {
      const color = colorMap.get(v.colorId) ?? {
        id: v.colorId, name: "", code: null, colors: null, type: "solid",
        deletedAt: null, deletedById: null, createdAt: new Date(), updatedAt: new Date(),
      };
      const imgs = variantImages.get(v.id) ?? [];
      const sizes = (variantSizes.get(v.id) ?? []).map((s) => ({
        size: { id: s.sizeId, value: s.sizeValue },
        quantity: s.quantity,
      }));
      return {
        id: v.id,
        price: Number(v.price),
        costPrice: Number(v.costPrice) || 0,
        percentDiscount: Number(v.percentDiscount) || 0,
        priceFinal: Math.round(
          (Number(v.price) || 0) *
            (1 - (Math.min(100, Math.max(0, Number(v.percentDiscount) || 0)) / 100)),
        ),
        profit:
          Math.round(
            (Number(v.price) || 0) *
              (1 - (Math.min(100, Math.max(0, Number(v.percentDiscount) || 0)) / 100)),
          ) - (Number(v.costPrice) || 0),
        isActive: v.isActive,
        deletedAt: v.deletedAt,
        color,
        images: imgs,
        sizes,
      };
    });

  return {
    id: row.id,
    productCode: row.productCode,
    name: row.name,
    slug: row.slug,
    description: restoreStoredText(row.description ?? ""),
    categoryId: row.categoryId,
    brandId: row.brandId,
    gender: row.gender,
    colors: row.colors,
    styles: row.styles,
    occasions: row.occasions,
    fits: row.fits,
    seasons: row.seasons,
    isActive: row.isActive,
    rating: row.rating,
    numReviews: row.numReviews,
    deletedAt: row.deletedAt,
    deletedById: row.deletedById,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    category: row.categoryName
      ? { id: row.catId!, name: row.categoryName, slug: row.categorySlug!, type: row.categoryType! }
      : { id: row.categoryId, name: "", slug: "", type: "" },
    brand: row.brandName
      ? { id: row.brandId2!, name: row.brandName, slug: row.brandSlug!, logoUrl: row.brandLogoUrl }
      : { id: row.brandId, name: "", slug: "", logoUrl: null },
    images: productImages,
    variants: productVariants,
  };
}

async function loadRelationsForProducts(rows: ProductRow[]): Promise<{
  colorMap: Map<string, ColorEntity>;
  variantImages: Map<string, VariantImageEntity[]>;
  variantSizes: Map<string, VariantSizeRow[]>;
  variantRows: VariantRow[];
  imageRows: ProductImageEntity[];
}> {
  if (!rows.length) {
    return {
      colorMap: new Map(),
      variantImages: new Map(),
      variantSizes: new Map(),
      variantRows: [],
      imageRows: [],
    };
  }
  const productIds = rows.map((r) => r.id);

  const [imageRows, variantRows] = await Promise.all([
    selectList<ProductImageEntity>("ProductMapper", "findImagesByProductIds", { productIds }),
    selectList<VariantRow>("VariantMapper", "findByProductIds", { productIds }),
  ]);

  const variantIds = variantRows.map((v) => v.id);
  const colorIds = [...new Set(variantRows.map((v) => v.colorId))];

  const [variantImageRows, variantSizeRows] = variantIds.length
    ? await Promise.all([
        selectList<VariantImageEntity>("VariantMapper", "findImagesByVariantIds", { variantIds }),
        selectList<VariantSizeRow>("VariantMapper", "findSizesByVariantIds", { variantIds }),
      ])
    : [[], []];

  const colorRows = colorIds.length
    ? (
        await Promise.all(
          colorIds.map((id) =>
            selectOne<ColorEntity>("ColorMapper", "findActiveById", { id }),
          ),
        )
      ).filter((row): row is ColorEntity => row != null)
    : [];

  const colorMap = new Map<string, ColorEntity>(colorRows.map((c) => [c.id, c]));
  const variantImages = new Map<string, VariantImageEntity[]>();
  for (const img of variantImageRows) {
    const arr = variantImages.get(img.variantId) ?? [];
    arr.push(img);
    variantImages.set(img.variantId, arr);
  }
  const variantSizes = new Map<string, VariantSizeRow[]>();
  for (const s of variantSizeRows) {
    const arr = variantSizes.get(s.variantId) ?? [];
    arr.push(s);
    variantSizes.set(s.variantId, arr);
  }

  return { colorMap, variantImages, variantSizes, variantRows, imageRows };
}

export const productRepository = {
  async findById(id: string): Promise<ProductDetail | null> {
    const row = await selectOne<ProductRow>("ProductMapper", "findById", { id });
    if (!row) return null;
    const { colorMap, variantImages, variantSizes, variantRows, imageRows } =
      await loadRelationsForProducts([row]);
    return buildProductWithRelations(row, imageRows, variantRows, colorMap, variantImages, variantSizes) as ProductDetail;
  },

  async findBySlug(slug: string): Promise<ProductDetail | null> {
    const row = await selectOne<ProductRow>("ProductMapper", "findBySlug", { slug });
    if (!row) return null;
    const { colorMap, variantImages, variantSizes, variantRows, imageRows } =
      await loadRelationsForProducts([row]);
    return buildProductWithRelations(row, imageRows, variantRows, colorMap, variantImages, variantSizes) as ProductDetail;
  },

  async findActiveBySlugs(slugs: string[]): Promise<ProductDetail[]> {
    if (!slugs.length) return [];
    const rows = await selectList<ProductRow>("ProductMapper", "findBySlugs", { slugs });
    if (!rows.length) return [];
    const { colorMap, variantImages, variantSizes, variantRows, imageRows } =
      await loadRelationsForProducts(rows);
    return rows.map((row) =>
      buildProductWithRelations(row, imageRows, variantRows, colorMap, variantImages, variantSizes),
    );
  },

  searchCompareCandidates(param: {
    categoryType: string;
    searchTerm: string | null;
    excludeSlugs: string[] | null;
    limit: number;
  }) {
    return selectList<{
      id: string;
      name: string;
      slug: string;
      categoryType: string;
      categoryName: string;
      imageUrl: string | null;
    }>("ProductMapper", "searchCompareCandidates", param);
  },

  async findByIdForStockSummary(id: string): Promise<ProductStockDetail | null> {
    return this.findById(id) as Promise<ProductStockDetail | null>;
  },

  async findMany(
    filters: {
      isActive?: boolean;
      categoryId?: string;
      brandId?: string;
      searchTerm?: string;
      categorySlug?: string;
      sortBy?: string;
      requireSellableVariant?: boolean;
    },
    pagination: ProductPagination,
    orderBy?: unknown,
  ): Promise<[ProductListItem[], number]> {
    const sortBy =
      typeof orderBy === "string" && orderBy
        ? orderBy
        : (filters.sortBy ?? null);
    const param = {
      isActive: filters.isActive ?? null,
      categoryId: filters.categoryId ?? null,
      brandId: filters.brandId ?? null,
      searchTerm: filters.searchTerm ?? null,
      categorySlug: filters.categorySlug ?? null,
      sortBy,
      requireSellableVariant: filters.requireSellableVariant ? true : null,
      limit: pagination.limit,
      offset: pagination.skip,
    };
    const [rows, countRow] = await Promise.all([
      selectList<ProductRow>("ProductMapper", "findMany", param),
      selectOne<{ count: string }>("ProductMapper", "countMany", param),
    ]);
    if (!rows.length) return [[], 0];
    const { colorMap, variantImages, variantSizes, variantRows, imageRows } =
      await loadRelationsForProducts(rows);
    const products = rows.map((row) =>
      buildProductWithRelations(row, imageRows, variantRows, colorMap, variantImages, variantSizes)
    );
    return [products, parseInt(countRow?.count ?? "0", 10)];
  },

  async findDeleted(pagination: ProductPagination) {
    const [rows, countRow] = await Promise.all([
      selectList<ProductRow>("ProductMapper", "findDeleted", { limit: pagination.limit, offset: pagination.skip }),
      selectOne<{ count: string }>("ProductMapper", "countDeleted", {}),
    ]);
    return [rows, parseInt(countRow?.count ?? "0", 10)] as [ProductRow[], number];
  },

  findCategoryById(id: string) {
    return selectOne("CategoryMapper", "findActiveById", { id });
  },

  async create(data: {
    name: string;
    description: string;
    categoryId: string;
    brandId: string;
    slug: string;
    images?: { create: { url: string; publicId: string; isMain: boolean; displayOrder: number }[] };
  }): Promise<ProductListItem> {
    const row = await selectOne<ProductEntity>("ProductMapper", "create", {
      name: data.name,
      slug: data.slug,
      description: data.description,
      categoryId: data.categoryId,
      brandId: data.brandId,
    });
    if (!row) throw new Error("Product creation failed");
    if (data.images?.create?.length) {
      await this.createManyImages(
        data.images.create.map((img) => ({
          productId: row.id,
          url: img.url,
          publicId: img.publicId,
          isMain: img.isMain,
          displayOrder: img.displayOrder,
        })),
      );
    }
    return (await this.findById(row.id)) as ProductListItem;
  },

  async updateById(id: string, data: Record<string, unknown>): Promise<ProductListItem> {
    await execute("ProductMapper", "update", { id, ...data });
    return (await this.findById(id)) as ProductListItem;
  },

  findActiveById(id: string) {
    return selectOne<ProductEntity>("ProductMapper", "findActiveById", { id });
  },

  findDeletedById(id: string) {
    return selectOne<ProductEntity>("ProductMapper", "findDeletedById", { id });
  },

  softDelete(id: string, deletedById: string) {
    return execute("ProductMapper", "softDelete", { id, deletedById });
  },

  restore(id: string) {
    return execute("ProductMapper", "restore", { id });
  },

  updateStatus(id: string, isActive: boolean) {
    return execute("ProductMapper", "updateStatus", { id, isActive });
  },

  async findReviews(
    filters: { productId?: string; isActive?: boolean },
    pagination: ProductPagination,
  ) {
    const param = {
      productId: filters.productId ?? null,
      isActive: filters.isActive ?? null,
      limit: pagination.limit,
      offset: pagination.skip,
    };
    const [rows, countRow] = await Promise.all([
      selectList<ProductReviewRow>("ProductMapper", "findReviews", param),
      selectOne<{ count: string }>("ProductMapper", "countReviews", param),
    ]);
    return [
      await attachReviewImages(rows.map(mapPublicReview)),
      parseInt(countRow?.count ?? "0", 10),
    ] as [
      Array<ReturnType<typeof mapPublicReview> & { images: { id: string; url: string; publicId: string }[] }>,
      number,
    ];
  },

  findImageById(productId: string, imageId: string) {
    return selectOne<ProductImageEntity>("ProductMapper", "findImageById", { productId, imageId });
  },

  deleteImage(imageId: string) {
    return execute("ProductMapper", "deleteImage", { imageId });
  },

  findNextProductImage(productId: string) {
    return selectOne<ProductImageEntity>("ProductMapper", "findNextProductImage", { productId });
  },

  setMainImage(imageId: string) {
    return execute("ProductMapper", "setMainImage", { imageId });
  },

  findMainImage(productId: string) {
    return selectOne<ProductImageEntity>("ProductMapper", "findMainImage", { productId });
  },

  findLastImageByOrder(productId: string) {
    return selectOne<ProductImageEntity>("ProductMapper", "findLastImageByOrder", { productId });
  },

  async createManyImages(data: {
    productId: string;
    url: string;
    publicId: string;
    isMain: boolean;
    displayOrder: number;
  }[]) {
    for (const img of data) {
      await pool.query(
        `INSERT INTO product_image (product_id, url, public_id, is_main, display_order)
         VALUES ($1, $2, $3, $4, $5)`,
        [img.productId, img.url, img.publicId, img.isMain, img.displayOrder],
      );
    }
  },

  findImagesByProductId(productId: string) {
    return selectList<ProductImageEntity>("ProductMapper", "findImagesByProductId", { productId });
  },

  unsetMainImages(productId: string) {
    return execute("ProductMapper", "unsetMainImages", { productId });
  },

  async reorderImages(productId: string, imageOrders: Array<{ id: string; displayOrder: number }>) {
    for (const item of imageOrders) {
      await execute("ProductMapper", "setMainImage", { imageId: item.id });
    }
  },

  async countActive(): Promise<number> {
    const row = await selectOne<{ count: string }>("ProductMapper", "countActive", {});
    return parseInt(row?.count ?? "0", 10);
  },

  async aggregateReviewStats(): Promise<{ averageRating: number; reviewCount: number }> {
    const row = await selectOne<{ averageRating: string; reviewCount: string }>(
      "ProductMapper", "aggregateReviewStats", {}
    );
    return {
      averageRating: parseFloat(row?.averageRating ?? "0"),
      reviewCount: parseInt(row?.reviewCount ?? "0", 10),
    };
  },

  async updateRatingStats(id: string, rating: number, numReviews: number) {
    await execute("ProductMapper", "updateRatingStats", { id, rating, numReviews });
  },
};
