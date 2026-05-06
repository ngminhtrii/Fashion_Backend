interface CategoryEntity {
  id: string;
  name: string;
  slug: string;
  type: string;
  description: string | null;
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
  isActive: category.isActive,
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});
