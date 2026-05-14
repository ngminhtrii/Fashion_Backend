interface CategoryEntity {
  id: string;
  name: string;
  slug: string;
  type: string;
  description: string | null;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
  bannerImageUrl: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const toCategoryDto = (category: CategoryEntity) => ({
  id: category.id,
  name: category.name,
  slug: category.slug,
  type: category.type,
  description: category.description,
  bannerTitle: category.bannerTitle,
  bannerSubtitle: category.bannerSubtitle,
  bannerImageUrl: category.bannerImageUrl,
  isActive: category.isActive,
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});
