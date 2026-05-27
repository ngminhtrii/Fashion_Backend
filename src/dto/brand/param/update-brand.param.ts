/** Tham số bind MyBatis cho UPDATE brand (nullable = không đổi cột trong XML). */
export type UpdateBrandParam = {
  brandId: string;
  name: string | null;
  slug: string | null;
  description: string | null;
  logoUrl: string | null;
  logoPublicId: string | null;
  isActive: boolean | null;
};

export const toUpdateBrandParam = (
  brandId: string,
  patch: Partial<Omit<UpdateBrandParam, "brandId">>,
): UpdateBrandParam => ({
  brandId,
  name: patch.name ?? null,
  slug: patch.slug ?? null,
  description: patch.description ?? null,
  logoUrl: patch.logoUrl ?? null,
  logoPublicId: patch.logoPublicId ?? null,
  isActive: patch.isActive ?? null,
});
