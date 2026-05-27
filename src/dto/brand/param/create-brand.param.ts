/**
 * Tham số bind MyBatis #{...} khi INSERT — tương đương object truyền vào mapper Java.
 * Không trùng CreateBrandRequest (client không gửi slug/logo).
 */
export type CreateBrandParam = {
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  logoPublicId: string | null;
  isActive: boolean;
};

export const toCreateBrandParam = (
  input: Pick<CreateBrandParam, "name" | "slug" | "description"> &
    Partial<Pick<CreateBrandParam, "logoUrl" | "logoPublicId" | "isActive">>,
): CreateBrandParam => ({
  name: input.name,
  slug: input.slug,
  description: input.description ?? null,
  logoUrl: input.logoUrl ?? null,
  logoPublicId: input.logoPublicId ?? null,
  isActive: input.isActive ?? true,
});
