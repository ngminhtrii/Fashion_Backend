import type { BrandEntity } from "../../types/entities";

/** Kết quả SELECT/RETURNING PostgreSQL (snake_case). */
export type BrandDbRow = {
  brand_id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  logo_public_id: string | null;
  is_active: boolean;
  deleted_at: Date | null;
  deleted_by_id: string | null;
  created_at: Date;
  updated_at: Date;
};

/** Giống MyBatis resultMap: DbRow → domain entity. */
export const toBrandEntity = (row: BrandDbRow): BrandEntity => ({
  id: row.brand_id,
  name: row.name,
  slug: row.slug,
  description: row.description,
  logoUrl: row.logo_url,
  logoPublicId: row.logo_public_id,
  isActive: row.is_active,
  deletedAt: row.deleted_at,
  deletedById: row.deleted_by_id,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const toBrandIdOnly = (row: { brand_id: string }): { id: string } => ({
  id: row.brand_id,
});
