/** Hàng DB từ BrandMapper (snake_case — đúng tên cột PostgreSQL). */
export type BrandRecord = {
  brand_id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  logo_public_id: string | null;
  is_active: boolean;
  deleted_at?: Date | null;
  deleted_by_id?: string | null;
  created_at: Date;
  updated_at: Date;
};

/** JSON API — bỏ cột nội bộ, không đổi tên field. */
export const toBrandDto = (brand: BrandRecord) => ({
  brand_id: brand.brand_id,
  name: brand.name,
  slug: brand.slug,
  description: brand.description,
  logo_url: brand.logo_url,
  logo_public_id: brand.logo_public_id,
  is_active: brand.is_active,
  created_at: brand.created_at,
  updated_at: brand.updated_at,
});
