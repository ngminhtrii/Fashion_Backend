import type { ProductDetail } from "./product.types";
import type { ProductSetImageDto } from "./product-set-image.types";
import type { ProductSetSaleStatus } from "../common/constants/product-set.constants";

export type ProductSetRecord = {
  product_set_id: string;
  name: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  cover_image_public_id?: string | null;
  is_active: boolean;
  sale_status: ProductSetSaleStatus;
  display_order: number;
  deleted_at?: Date | null;
  deleted_by_id?: string | null;
  created_at: Date;
  updated_at: Date;
};

export type ProductSetItemRecord = {
  product_set_item_id: string;
  product_set_id: string;
  product_id: string;
  default_variant_id: string | null;
  role_label: string | null;
  is_required: boolean;
  display_order: number;
};

export type ProductSetItemInput = {
  productId: string;
  defaultVariantId?: string | null;
  roleLabel?: string | null;
  isRequired?: boolean;
  displayOrder?: number;
};

export type CreateProductSetInput = {
  name: string;
  description?: string | null;
  saleStatus?: ProductSetSaleStatus;
  displayOrder?: number;
  items: ProductSetItemInput[];
};

export type UpdateProductSetInput = {
  name?: string;
  description?: string | null;
  saleStatus?: ProductSetSaleStatus;
  displayOrder?: number;
  items?: ProductSetItemInput[];
};

/** Public / admin list card (items optional for list). */
export type ProductSetSummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  coverImageUrl: string | null;
  isActive: boolean;
  saleStatus: ProductSetSaleStatus;
  displayOrder: number;
  itemCount: number;
  /** Tổng giá thấp nhất các sản phẩm trong set (sau giảm giá). */
  totalPrice: number;
  /** Khoảng giá set (tổng min → tổng max theo sản phẩm). */
  priceRange: {
    min: number | null;
    max: number | null;
    isSinglePrice: boolean;
  };
  /** Thương hiệu các sản phẩm trong set (gộp, cách nhau bởi dấu phẩy). */
  brandNames: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ProductSetItemDetail = {
  id: string;
  productId: string;
  defaultVariantId: string | null;
  roleLabel: string | null;
  isRequired: boolean;
  displayOrder: number;
  product: ProductDetail | null;
};

export type ProductSetDetail = ProductSetSummary & {
  items: ProductSetItemDetail[];
  /** Admin: tất cả ảnh (kể cả ẩn). Public: chỉ ảnh visible. */
  images: ProductSetImageDto[];
};
