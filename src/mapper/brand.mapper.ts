import type { BrandEntity } from "../types/entities";

export const toBrandDto = (brand: BrandEntity) => ({
  id: brand.id,
  name: brand.name,
  slug: brand.slug,
  description: brand.description,
  logoUrl: brand.logoUrl,
  logoPublicId: brand.logoPublicId ?? null,
  isActive: brand.isActive,
  createdAt: brand.createdAt,
  updatedAt: brand.updatedAt,
});
