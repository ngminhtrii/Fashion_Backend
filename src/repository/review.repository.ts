import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

const adminListInclude = {
  user: {
    select: { id: true, name: true, email: true, avatarUrl: true },
  },
  product: { select: { id: true, name: true, slug: true } },
  orderItem: { select: { productName: true, image: true } },
} satisfies Prisma.ReviewInclude;

const detailInclude = {
  ...adminListInclude,
  likes: { select: { userId: true } },
} satisfies Prisma.ReviewInclude;

export const reviewRepository = {
  /**
   * Lấy danh sách đánh giá (admin)
   * @param where Where
   * @param skip Skip
   * @param limit Limit
   * @returns Promise<{ data: Review[]; total: number }>
   */
  listAdmin(where: Prisma.ReviewWhereInput, skip: number, limit: number) {
    return Promise.all([
      prisma.review.findMany({
        where,
        skip,
        take: limit,
        include: adminListInclude,
        orderBy: { createdAt: "desc" },
      }),
      prisma.review.count({ where }),
    ]);
  },

  /**
   * Tìm đánh giá theo ID
   * @param id ID đánh giá
   * @returns Promise<Review>
   */
  findActiveById(id: string) {
    return prisma.review.findFirst({
      where: { id, deletedAt: null },
    });
  },

  /**
   * Tìm đánh giá chi tiết theo ID
   * @param id ID đánh giá
   * @returns Promise<Review>
   */
  findDetailById(id: string) {
    return prisma.review.findFirst({
      where: { id, deletedAt: null },
      include: detailInclude,
    });
  },

  /**
   * Cập nhật trạng thái đánh giá
   * @param id ID đánh giá
   * @param isActive Trạng thái
   * @returns Promise<Review>
   */
  updateStatus(id: string, isActive: boolean) {
    return prisma.review.update({
      where: { id },
      data: { isActive },
    });
  },
};
