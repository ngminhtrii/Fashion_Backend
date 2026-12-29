import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../../common/constants/error-messages.vi";
import { SuccessMessages } from "../../common/constants/success-messages.vi";
import { STOCK_STATUS } from "../../common/constants/product.constants";
import { productRepository } from "../../repository/product.repository";
import { productStockService } from "./product-stock.service";
import type { ProductDetail } from "../../types/product.types";

type ProductVariant = ProductDetail["variants"][number];

const MIN_PRODUCTS = 2;
const MAX_PRODUCTS = 3;

const STOCK_LABEL: Record<string, string> = {
  [STOCK_STATUS.IN_STOCK]: "Còn hàng",
  [STOCK_STATUS.LOW_STOCK]: "Sắp hết hàng",
  [STOCK_STATUS.OUT_OF_STOCK]: "Hết hàng",
};

type SpecKey =
  | "price"
  | "brand"
  | "discount"
  | "rating"
  | "stock"
  | "colors"
  | "sizes"
  | "styles"
  | "fits"
  | "occasions"
  | "seasons";

type Highlight = "min" | "max" | null;

const SPEC_META: Record<SpecKey, { label: string; highlight: Highlight }> = {
  price: { label: "Giá", highlight: "min" },
  brand: { label: "Thương hiệu", highlight: null },
  discount: { label: "Giảm giá", highlight: "max" },
  rating: { label: "Đánh giá", highlight: "max" },
  stock: { label: "Tồn kho", highlight: null },
  colors: { label: "Màu sắc", highlight: null },
  sizes: { label: "Kích thước còn hàng", highlight: null },
  styles: { label: "Phong cách", highlight: null },
  fits: { label: "Form dáng", highlight: null },
  occasions: { label: "Dịp mặc", highlight: null },
  seasons: { label: "Mùa", highlight: null },
};

const COMMON_KEYS: SpecKey[] = [
  "price",
  "brand",
  "discount",
  "rating",
  "stock",
  "colors",
];

const CLOTHING_EXTRA: SpecKey[] = [
  "sizes",
  "styles",
  "fits",
  "occasions",
  "seasons",
];

/** Thêm loại mới (Nón, Nhẫn, ...) bằng một dòng ở đây. */
const EXTRA_BY_TYPE: Record<string, SpecKey[]> = {
  Áo: CLOTHING_EXTRA,
  Quần: CLOTHING_EXTRA,
};

const DEFAULT_EXTRA: SpecKey[] = CLOTHING_EXTRA;

export type CompareSpec = {
  key: SpecKey;
  label: string;
  values: string[];
  bestIndexes: number[];
};

export type CompareColor = { name: string; code: string | null };

export type CompareProductView = {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  brandName: string;
  categoryName: string;
  categoryType: string;
  minSalePrice: number | null;
  maxSalePrice: number | null;
  maxDiscountPercent: number;
  rating: number;
  numReviews: number;
  stockStatus: string;
  colors: CompareColor[];
};

type BuiltProduct = CompareProductView & {
  sizeLabels: string[];
  styles: string[];
  fits: string[];
  occasions: string[];
  seasons: string[];
  priceValue: number | null;
  discountValue: number;
  ratingValue: number | null;
};

const formatMoney = (value: number) =>
  `${value.toLocaleString("vi-VN")}đ`;

const joinList = (values: string[]) =>
  values.map((item) => item.trim()).filter(Boolean).join(", ");

const activeVariants = (product: ProductDetail): ProductVariant[] =>
  product.variants.filter((variant) => variant.isActive && !variant.deletedAt);

const salePrice = (variant: ProductVariant): number => {
  const base = Number(variant.price);
  const pct = Math.min(100, Math.max(0, Number(variant.percentDiscount ?? 0)));
  if (!Number.isFinite(base)) return NaN;
  return Math.round(base * (1 - pct / 100));
};

const buildProduct = (product: ProductDetail): BuiltProduct => {
  const variants = activeVariants(product);
  const summary = productStockService.computeVariantSummary(product.variants);
  const prices = variants.map(salePrice).filter((price) => Number.isFinite(price));
  const min = prices.length ? Math.min(...prices) : null;
  const max = prices.length ? Math.max(...prices) : null;
  const maxDiscount = variants.reduce(
    (acc, variant) => Math.max(acc, Number(variant.percentDiscount) || 0),
    0,
  );
  const colors: CompareColor[] = [];
  const seenColors = new Set<string>();
  const sizes = new Map<string, string>();
  for (const variant of variants) {
    if (!seenColors.has(variant.color.id)) {
      seenColors.add(variant.color.id);
      colors.push({ name: variant.color.name, code: variant.color.code });
    }
    for (const row of variant.sizes) {
      if (row.quantity <= 0) continue;
      sizes.set(row.size.value, String(row.size.value));
    }
  }
  const image =
    product.images.find((item) => item.isMain)?.url ??
    product.images[0]?.url ??
    variants.flatMap((variant) => variant.images).find((item) => item.isMain)?.url ??
    variants.flatMap((variant) => variant.images)[0]?.url ??
    null;

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    imageUrl: image,
    brandName: product.brand.name,
    categoryName: product.category.name,
    categoryType: product.category.type,
    minSalePrice: min,
    maxSalePrice: max,
    maxDiscountPercent: maxDiscount,
    rating: Number(product.rating) || 0,
    numReviews: product.numReviews,
    stockStatus: summary.stockStatus,
    colors,
    sizeLabels: [...sizes.entries()]
      .sort((a, b) =>
        String(a[0]).localeCompare(String(b[0]), "vi", { numeric: true }),
      )
      .map(([, label]) => label),
    styles: product.styles ?? [],
    fits: product.fits ?? [],
    occasions: product.occasions ?? [],
    seasons: product.seasons ?? [],
    priceValue: min,
    discountValue: maxDiscount,
    ratingValue: product.numReviews > 0 ? Number(product.rating) || 0 : null,
  };
};

const displayValue = (product: BuiltProduct, key: SpecKey): string => {
  switch (key) {
    case "price":
      if (product.minSalePrice == null || product.maxSalePrice == null) return "";
      return product.minSalePrice === product.maxSalePrice
        ? formatMoney(product.minSalePrice)
        : `${formatMoney(product.minSalePrice)} – ${formatMoney(product.maxSalePrice)}`;
    case "brand":
      return product.brandName;
    case "discount":
      return product.maxDiscountPercent > 0 ? `${product.maxDiscountPercent}%` : "";
    case "rating":
      return product.numReviews > 0
        ? `${product.rating.toFixed(1)} (${product.numReviews} đánh giá)`
        : "";
    case "stock":
      return STOCK_LABEL[product.stockStatus] ?? "";
    case "colors":
      return joinList(product.colors.map((color) => color.name));
    case "sizes":
      return joinList(product.sizeLabels);
    case "styles":
      return joinList(product.styles);
    case "fits":
      return joinList(product.fits);
    case "occasions":
      return joinList(product.occasions);
    case "seasons":
      return joinList(product.seasons);
    default:
      return "";
  }
};

const numericValue = (product: BuiltProduct, key: SpecKey): number | null => {
  if (key === "price") return product.priceValue;
  if (key === "discount") return product.discountValue > 0 ? product.discountValue : null;
  if (key === "rating") return product.ratingValue;
  return null;
};

const bestIndexesFor = (products: BuiltProduct[], key: SpecKey): number[] => {
  const highlight = SPEC_META[key].highlight;
  if (!highlight) return [];
  const scored = products
    .map((product, index) => ({ index, value: numericValue(product, key) }))
    .filter((item): item is { index: number; value: number } => item.value != null);
  if (scored.length < 2) return [];
  const target =
    highlight === "min"
      ? Math.min(...scored.map((item) => item.value))
      : Math.max(...scored.map((item) => item.value));
  const winners = scored.filter((item) => item.value === target).map((item) => item.index);
  if (winners.length === scored.length) return [];
  return winners;
};

const buildSpecs = (products: BuiltProduct[], keys: SpecKey[]): CompareSpec[] =>
  keys
    .map((key) => {
      const values = products.map((product) => displayValue(product, key));
      return {
        key,
        label: SPEC_META[key].label,
        values,
        bestIndexes: values.some((value) => value.trim()) ? bestIndexesFor(products, key) : [],
      };
    })
    .filter((spec) => spec.values.some((value) => value.trim()));

const parseSlugList = (raw: string | undefined): string[] => {
  const slugs = (raw ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean);
  return [...new Set(slugs)];
};

const toView = (product: BuiltProduct): CompareProductView => ({
  id: product.id,
  slug: product.slug,
  name: product.name,
  imageUrl: product.imageUrl,
  brandName: product.brandName,
  categoryName: product.categoryName,
  categoryType: product.categoryType,
  minSalePrice: product.minSalePrice,
  maxSalePrice: product.maxSalePrice,
  maxDiscountPercent: product.maxDiscountPercent,
  rating: product.rating,
  numReviews: product.numReviews,
  stockStatus: product.stockStatus,
  colors: product.colors,
});

export const productCompareService = {
  async compare(rawSlugs: string | undefined) {
    const slugs = parseSlugList(rawSlugs);
    if (slugs.length < MIN_PRODUCTS || slugs.length > MAX_PRODUCTS) {
      throw new AppError(ErrorMessages.COMPARE_SLUGS_INVALID, 400);
    }

    const found = await productRepository.findActiveBySlugs(slugs);
    const bySlug = new Map(found.map((product) => [product.slug, product]));
    const ordered = slugs
      .map((slug) => bySlug.get(slug))
      .filter((product): product is ProductDetail => Boolean(product));
    if (ordered.length !== slugs.length) {
      throw new AppError(ErrorMessages.COMPARE_PRODUCTS_NOT_FOUND, 400);
    }

    const categoryType = ordered[0].category.type?.trim() ?? "";
    if (
      !categoryType ||
      ordered.some((product) => (product.category.type?.trim() ?? "") !== categoryType)
    ) {
      throw new AppError(ErrorMessages.COMPARE_TYPE_MISMATCH, 400);
    }

    const products = ordered.map(buildProduct);
    const keys = [
      ...COMMON_KEYS,
      ...(EXTRA_BY_TYPE[categoryType] ?? DEFAULT_EXTRA),
    ];
    const specs = buildSpecs(products, keys);

    return {
      data: {
        categoryType,
        products: products.map(toView),
        specs,
      },
      message: SuccessMessages.COMPARE_RETRIEVED,
      statusCode: 200,
    };
  },

  async searchCandidates(query: {
    type?: string;
    q?: string;
    exclude?: string;
  }) {
    const categoryType = query.type?.trim() ?? "";
    if (!categoryType) {
      throw new AppError(ErrorMessages.COMPARE_TYPE_REQUIRED, 400);
    }
    const searchTerm = query.q?.trim() || null;
    const excludeSlugs = parseSlugList(query.exclude);
    const data = await productRepository.searchCompareCandidates({
      categoryType,
      searchTerm,
      excludeSlugs: excludeSlugs.length ? excludeSlugs : null,
      limit: 8,
    });
    return {
      data,
      message: SuccessMessages.LIST_RETRIEVED,
      statusCode: 200,
    };
  },
};
