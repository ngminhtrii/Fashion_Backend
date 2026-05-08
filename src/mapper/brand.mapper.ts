interface BrandEntity {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  logoPublicId?: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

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
