import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

const listInclude = {
  color: true,
  product: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { displayOrder: "asc" as const } },
  sizes: { include: { size: true } },
} satisfies Prisma.VariantInclude;

const deletedListInclude = {
  color: true,
  product: { select: { id: true, name: true } },
} satisfies Prisma.VariantInclude;

const detailInclude = {
  color: true,
  product: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { displayOrder: "asc" as const } },
  sizes: {
    include: { size: true },
    orderBy: { size: { value: "asc" as const } },
  },
} satisfies Prisma.VariantInclude;

const byProductInclude = {
  color: true,
  images: { orderBy: { displayOrder: "asc" as const } },
  sizes: {
    include: { size: true },
    orderBy: { size: { value: "asc" as const } },
  },
} satisfies Prisma.VariantInclude;

const createInclude = {
  color: true,
  images: true,
  sizes: { include: { size: true } },
} satisfies Prisma.VariantInclude;

export const variantRepository = {
  /**
   * Lấy danh sách biến thể hoạt động
   * @param skip Skip
   * @param limit Limit
   * @returns Promise<{ data: Variant[]; total: number }>
   */
  listActive(skip: number, limit: number) {
    const where: Prisma.VariantWhereInput = { deletedAt: null };
    return Promise.all([
      prisma.variant.findMany({
        where,
        skip,
        take: limit,
        include: listInclude,
        orderBy: { createdAt: "desc" },
      }),
      prisma.variant.count({ where }),
    ]);
  },

  /**
   * Lấy danh sách biến thể đã xóa
   * @param skip Skip
   * @param limit Limit
   * @returns Promise<{ data: Variant[]; total: number }>
   */
  listDeleted(skip: number, limit: number) {
    const where: Prisma.VariantWhereInput = { deletedAt: { not: null } };
    return Promise.all([
      prisma.variant.findMany({
        where,
        skip,
        take: limit,
        include: deletedListInclude,
        orderBy: { deletedAt: "desc" },
      }),
      prisma.variant.count({ where }),
    ]);
  },

  /**
   * Tìm biến thể hoạt động theo ID
   * @param id ID biến thể
   * @returns Promise<Variant | null>
   */
  findActiveById(id: string) {
    return prisma.variant.findFirst({
      where: { id, deletedAt: null },
      include: detailInclude,
    });
  },

  /**
   * Tìm biến thể hoạt động theo ID (không include)
   * @param id ID biến thể
   * @returns Promise<Variant | null>
   */
  findActiveByIdPlain(id: string) {
    return prisma.variant.findFirst({
      where: { id, deletedAt: null },
    });
  },

  /**
   * Tìm biến thể đã xóa theo ID
   * @param id ID biến thể
   * @returns Promise<Variant | null>
   */
  findTrashedById(id: string) {
    return prisma.variant.findFirst({
      where: { id, deletedAt: { not: null } },
    });
  },

  /**
   * Tìm biến thể theo ID sản phẩm
   * @param productId ID sản phẩm
   * @returns Promise<Variant[]>
   */
  findByProductId(productId: string) {
    return prisma.variant.findMany({
      where: { productId, deletedAt: null },
      include: byProductInclude,
    });
  },

  /**
   * Tìm sản phẩm hoạt động theo ID
   * @param id ID sản phẩm
   * @returns Promise<Product | null>
   */
  findActiveProduct(id: string) {
    return prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
  },

  /**
   * Tìm màu sắc hoạt động theo ID
   * @param id ID màu sắc
   * @returns Promise<Color | null>
   */
  findActiveColor(id: string) {
    return prisma.color.findFirst({
      where: { id, deletedAt: null },
    });
  },

  /**
   * Tạo biến thể
   * @param data Data
   * @returns Promise<Variant>
   */
  create(data: Prisma.VariantUncheckedCreateInput) {
    return prisma.variant.create({
      data,
      include: createInclude,
    });
  },

  /**
   * Chạy transaction
   * @param fn Function
   * @returns Promise<T>
   */
  runTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return prisma.$transaction(fn);
  },

  /**
   * Cập nhật biến thể trong transaction
   * @param tx Transaction client
   * @param id ID biến thể
   * @param variantData Data
   * @param sizes Sizes
   * @returns Promise<Variant>
   */
  updateInTransaction(
    tx: Prisma.TransactionClient,
    id: string,
    variantData: Prisma.VariantUncheckedUpdateInput,
    sizes?: Array<{
      sizeId: string;
      quantity: number;
      sku?: string;
      isSizeAvailable?: boolean;
    }>,
  ) {
    if (sizes) {
      return tx.variantSize.deleteMany({ where: { variantId: id } }).then(() =>
        tx.variantSize
          .createMany({
            data: sizes.map((s) => ({
              variantId: id,
              sizeId: s.sizeId,
              quantity: s.quantity,
              sku: s.sku,
              isSizeAvailable: s.isSizeAvailable ?? true,
            })),
          })
          .then(() =>
            tx.variant.update({
              where: { id },
              data: variantData,
              include: createInclude,
            }),
          ),
      );
    }
    return tx.variant.update({
      where: { id },
      data: variantData,
      include: createInclude,
    });
  },

  /**
   * Xóa biến thể
   * @param id ID biến thể
   * @param deletedById ID người xóa
   * @returns Promise<Variant>
   */
  softDelete(id: string, deletedById: string) {
    return prisma.variant.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  /**
   * Khôi phục biến thể
   * @param id ID biến thể
   * @returns Promise<Variant>
   */
  restore(id: string) {
    return prisma.variant.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },

  /**
   * Cập nhật trạng thái biến thể
   * @param id ID biến thể
   * @param isActive Trạng thái
   * @returns Promise<Variant>
   */
  updateStatus(id: string, isActive: boolean) {
    return prisma.variant.update({
      where: { id },
      data: { isActive },
    });
  },

  /**
   * Tìm max display order ảnh biến thể
   * @param variantId ID biến thể
   * @returns Promise<VariantImage | null>
   */
  findMaxImageDisplayOrder(variantId: string) {
    return prisma.variantImage.findFirst({
      where: { variantId },
      orderBy: { displayOrder: "desc" },
    });
  },

  /**
   * Kiểm tra ảnh chính biến thể
   * @param variantId ID biến thể
   * @returns Promise<VariantImage | null>
   */
  hasMainImage(variantId: string) {
    return prisma.variantImage.findFirst({
      where: { variantId, isMain: true },
    });
  },

  /**
   * Tạo nhiều ảnh biến thể
   * @param data Data
   * @returns Promise<VariantImage[]>
   */
  createManyImages(data: Prisma.VariantImageCreateManyInput[]) {
    return prisma.variantImage.createMany({ data });
  },

  /**
   * Lấy danh sách ảnh biến thể
   * @param variantId ID biến thể
   * @returns Promise<VariantImage[]>
   */
  listImages(variantId: string) {
    return prisma.variantImage.findMany({
      where: { variantId },
      orderBy: { displayOrder: "asc" },
    });
  },

  /**
   * Tìm ảnh biến thể
   * @param variantId ID biến thể
   * @param imageId ID ảnh
   * @returns Promise<VariantImage | null>
   */
  findImage(variantId: string, imageId: string) {
    return prisma.variantImage.findFirst({
      where: { id: imageId, variantId },
    });
  },

  /**
   * Tìm ảnh biến thể đầu tiên
   * @param variantId ID biến thể
   * @returns Promise<VariantImage | null>
   */
  findFirstImage(variantId: string) {
    return prisma.variantImage.findFirst({
      where: { variantId },
      orderBy: { displayOrder: "asc" },
    });
  },

  /**
   * Xóa ảnh biến thể
   * @param imageId ID ảnh
   * @returns Promise<VariantImage>
   */
  deleteImage(imageId: string) {
    return prisma.variantImage.delete({ where: { id: imageId } });
  },

  /**
   * Đặt ảnh chính biến thể
   * @param imageId ID ảnh
   * @returns Promise<VariantImage>
   */
  setImageMain(imageId: string) {
    return prisma.variantImage.update({
      where: { id: imageId },
      data: { isMain: true },
    });
  },

  /**
   * Xóa tất cả ảnh chính biến thể
   * @param variantId ID biến thể
   * @returns Promise<VariantImage[]>
   */
  clearMainImages(variantId: string) {
    return prisma.variantImage.updateMany({
      where: { variantId, isMain: true },
      data: { isMain: false },
    });
  },

  /**
   * Sắp xếp lại ảnh biến thể
   * @param variantId ID biến thể
   * @param imageOrders Danh sách ảnh
   * @returns Promise<VariantImage[]>
   */
  reorderImages(
    variantId: string,
    imageOrders: Array<{ id: string; displayOrder: number }>,
  ) {
    return prisma.$transaction(
      imageOrders.map((item) =>
        prisma.variantImage.updateMany({
          where: { id: item.id, variantId },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );
  },
};
