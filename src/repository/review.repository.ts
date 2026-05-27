import { selectOne, selectList } from "../config/sql-mapper";
import type { ReviewEntity } from "../types/entities";

export type ReviewAdminRow = ReviewEntity & {
  userName: string;
  userEmail: string;
  userAvatarUrl: string | null;
  productName: string;
  productSlug: string;
  orderItemProductName: string;
  orderItemImage: string;
};

export type ReviewDetailRow = ReviewAdminRow & {
  likes?: { userId: string }[];
};

export const reviewRepository = {
  async listAdmin(
    filters: { productId?: string; userId?: string; isActive?: boolean; deletedAtNull?: boolean },
    skip: number,
    limit: number,
  ): Promise<[ReviewAdminRow[], number]> {
    const param = {
      productId: filters.productId ?? null,
      userId: filters.userId ?? null,
      isActive: filters.isActive ?? null,
      deletedAtNull: filters.deletedAtNull ?? true,
      limit,
      offset: skip,
    };
    const [data, countRow] = await Promise.all([
      selectList<ReviewAdminRow>("ReviewMapper", "listAdmin", param),
      selectOne<{ count: string }>("ReviewMapper", "countAdmin", param),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  findActiveById(id: string) {
    return selectOne<ReviewEntity>("ReviewMapper", "findActiveById", { id });
  },

  findDetailById(id: string) {
    return selectOne<ReviewDetailRow>("ReviewMapper", "findDetailById", { id });
  },

  updateStatus(id: string, isActive: boolean) {
    return selectOne<ReviewEntity>("ReviewMapper", "updateStatus", { id, isActive });
  },

  create(data: {
    userId: string;
    productId: string;
    orderItemId: string;
    rating: number;
    content: string;
  }) {
    return selectOne<ReviewEntity>("ReviewMapper", "create", data);
  },

  update(id: string, data: { rating?: number; content?: string; isActive?: boolean }) {
    return selectOne<ReviewEntity>("ReviewMapper", "update", {
      id,
      rating: data.rating ?? null,
      content: data.content ?? null,
      isActive: data.isActive ?? null,
    });
  },

  softDelete(id: string, deletedById: string) {
    return selectOne<ReviewEntity>("ReviewMapper", "softDelete", { id, deletedById });
  },
};
