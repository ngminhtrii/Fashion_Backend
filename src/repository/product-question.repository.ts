import { selectOne, selectList } from "../config/sql-mapper";
import type { ProductQuestionStatus } from "../common/constants/product-question.constants";

export type ProductQuestionRow = {
  id: string;
  productId: string;
  userId: string;
  content: string;
  status: ProductQuestionStatus;
  answer: string | null;
  answeredBy: string | null;
  answeredAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProductQuestionPublicRow = {
  id: string;
  content: string;
  answer: string;
  askedByName: string;
  createdAt: string;
  answeredAt: string;
};

export type ProductQuestionAdminRow = {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  content: string;
  status: ProductQuestionStatus;
  answer: string | null;
  askedByName: string;
  answeredByName: string | null;
  createdAt: string;
  answeredAt: string | null;
};

const NS = "ProductQuestionMapper";

export const productQuestionRepository = {
  findSellableProduct(productId: string) {
    return selectOne<{ id: string; name: string; isActive: boolean }>(
      NS,
      "findSellableProduct",
      { productId },
    );
  },

  async countByUserAndProduct(userId: string, productId: string) {
    const row = await selectOne<{ openCount: string; pendingCount: string }>(
      NS,
      "countByUserAndProduct",
      { userId, productId },
    );
    return {
      openCount: parseInt(row?.openCount ?? "0", 10),
      pendingCount: parseInt(row?.pendingCount ?? "0", 10),
    };
  },

  create(data: { productId: string; userId: string; content: string }) {
    return selectOne<ProductQuestionRow>(NS, "create", data);
  },

  async listAnsweredByProduct(productId: string, skip: number, limit: number) {
    const param = { productId, offset: skip, limit };
    const [data, countRow] = await Promise.all([
      selectList<ProductQuestionPublicRow>(NS, "listAnsweredByProduct", param),
      selectOne<{ count: string }>(NS, "countAnsweredByProduct", param),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)] as const;
  },

  async listAdmin(
    filters: { status: ProductQuestionStatus | null; search: string | null },
    skip: number,
    limit: number,
  ) {
    const param = {
      status: filters.status,
      search: filters.search,
      offset: skip,
      limit,
    };
    const [data, countRow] = await Promise.all([
      selectList<ProductQuestionAdminRow>(NS, "listAdmin", param),
      selectOne<{ count: string }>(NS, "countAdmin", param),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)] as const;
  },

  findById(id: string) {
    return selectOne<ProductQuestionRow>(NS, "findById", { id });
  },

  answer(id: string, answer: string, answeredBy: string) {
    return selectOne<{ id: string; status: ProductQuestionStatus; answer: string; answeredAt: string }>(
      NS,
      "answer",
      { id, answer, answeredBy },
    );
  },

  hide(id: string) {
    return selectOne<{ id: string; status: ProductQuestionStatus }>(NS, "hide", { id });
  },

  unhide(id: string) {
    return selectOne<{ id: string; status: ProductQuestionStatus }>(NS, "unhide", { id });
  },
};
