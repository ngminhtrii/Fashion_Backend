import { ChatMessageRole, Prisma } from "@prisma/client";
import prisma from "../config/database";
import { PRODUCT_LIST_INCLUDE } from "../common/constants/product.prisma";
import { ProductListItem } from "../types/product.types";
import { productSearchRepository } from "./product-search.repository";

const CANDIDATE_POOL_SIZE = 40;
const USER_CONTEXT_ORDER_LIMIT = 5;
const USER_CONTEXT_WISHLIST_LIMIT = 10;

export type UserAiContext = {
  recentOrderProductIds: string[];
  wishlistProductIds: string[];
  cartProductIds: string[];
  categoryIds: string[];
  brandIds: string[];
};

export const aiRepository = {
  /**
   * Lấy context người dùng
   * @param userId ID người dùng
   * @returns Context người dùng
   */
  async getUserContext(userId: string): Promise<UserAiContext> {
    const [orders, wishlists, cart] = await Promise.all([
      prisma.order.findMany({
        where: {
          userId,
          status: { in: ["completed", "shipping", "confirmed", "processing"] },
        },
        orderBy: { createdAt: "desc" },
        take: USER_CONTEXT_ORDER_LIMIT,
        select: {
          items: {
            select: {
              variant: {
                select: {
                  productId: true,
                  product: { select: { categoryId: true, brandId: true } },
                },
              },
            },
          },
        },
      }),
      prisma.wishlist.findMany({
        where: { userId },
        orderBy: { addedAt: "desc" },
        take: USER_CONTEXT_WISHLIST_LIMIT,
        select: {
          productId: true,
          product: { select: { categoryId: true, brandId: true } },
        },
      }),
      prisma.cart.findUnique({
        where: { userId },
        select: {
          items: {
            select: {
              variant: {
                select: {
                  productId: true,
                  product: { select: { categoryId: true, brandId: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    const recentOrderProductIds: string[] = [];
    const categoryIds = new Set<string>();
    const brandIds = new Set<string>();

    for (const order of orders) {
      for (const item of order.items) {
        recentOrderProductIds.push(item.variant.productId);
        categoryIds.add(item.variant.product.categoryId);
        brandIds.add(item.variant.product.brandId);
      }
    }

    const wishlistProductIds = wishlists.map((w) => w.productId);
    for (const w of wishlists) {
      categoryIds.add(w.product.categoryId);
      brandIds.add(w.product.brandId);
    }

    const cartProductIds = cart?.items.map((i) => i.variant.productId) ?? [];
    for (const item of cart?.items ?? []) {
      categoryIds.add(item.variant.product.categoryId);
      brandIds.add(item.variant.product.brandId);
    }

    return {
      recentOrderProductIds: [...new Set(recentOrderProductIds)],
      wishlistProductIds,
      cartProductIds: [...new Set(cartProductIds)],
      categoryIds: [...categoryIds],
      brandIds: [...brandIds],
    };
  },

  /**
   * Tìm sản phẩm ứng viên
   * @param options Options
   * @returns Sản phẩm ứng viên
   */
  async findCandidateProducts(options: {
    excludeProductIds?: string[];
    categoryIds?: string[];
    brandIds?: string[];
    searchTerm?: string;
    limit?: number;
  }): Promise<ProductListItem[]> {
    const limit = options.limit ?? CANDIDATE_POOL_SIZE;
    const exclude = options.excludeProductIds ?? [];

    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      isActive: true,
      id: exclude.length ? { notIn: exclude } : undefined,
    };

    if (options.searchTerm?.trim()) {
      const ftsHits = await productSearchRepository.searchByFullText(
        options.searchTerm.trim(),
        limit,
      );
      if (ftsHits.length) {
        const ids = ftsHits.map((h) => h.id);
        return prisma.product
          .findMany({
            where: {
              deletedAt: null,
              isActive: true,
              id: { in: ids, notIn: exclude.length ? exclude : undefined },
            },
            include: PRODUCT_LIST_INCLUDE,
          })
          .then((rows) => {
            const order = new Map(ids.map((id, i) => [id, i]));
            return rows.sort(
              (a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99),
            );
          });
      }
    } else if (options.categoryIds?.length || options.brandIds?.length) {
      const or: Prisma.ProductWhereInput[] = [];
      if (options.categoryIds?.length) {
        or.push({ categoryId: { in: options.categoryIds } });
      }
      if (options.brandIds?.length) {
        or.push({ brandId: { in: options.brandIds } });
      }
      if (or.length) where.OR = or;
    }

    let products = await prisma.product.findMany({
      where,
      take: limit,
      orderBy: [
        { rating: "desc" },
        { numReviews: "desc" },
        { createdAt: "desc" },
      ],
      include: PRODUCT_LIST_INCLUDE,
    });

    if (
      products.length < limit &&
      (options.categoryIds?.length || options.brandIds?.length)
    ) {
      const fallback = await prisma.product.findMany({
        where: {
          deletedAt: null,
          isActive: true,
          id: { notIn: [...exclude, ...products.map((p) => p.id)] },
        },
        take: limit - products.length,
        orderBy: [{ rating: "desc" }, { createdAt: "desc" }],
        include: PRODUCT_LIST_INCLUDE,
      });
      products = [...products, ...fallback];
    }

    return products.slice(0, limit);
  },

  /**
   * Tìm sản phẩm theo ID
   * @param ids ID sản phẩm
   * @returns Sản phẩm theo ID
   */
  async findProductsByIds(ids: string[]): Promise<ProductListItem[]> {
    if (!ids.length) return [];
    return prisma.product.findMany({
      where: { id: { in: ids }, deletedAt: null, isActive: true },
      include: PRODUCT_LIST_INCLUDE,
    });
  },

  /**
   * Tìm meta sản phẩm hoạt động
   * @param productId ID sản phẩm
   * @returns Meta sản phẩm hoạt động
   */
  async findActiveProductMeta(productId: string) {
    return prisma.product.findFirst({
      where: { id: productId, deletedAt: null, isActive: true },
      select: {
        id: true,
        name: true,
        categoryId: true,
        brandId: true,
        category: { select: { name: true } },
        brand: { select: { name: true } },
      },
    });
  },

  /**
   * Tạo session chat
   * @param data Thông tin session chat
   * @returns Session chat đã tạo
   */
  createChatSession(data: { userId?: string; guestId?: string }) {
    return prisma.chatSession.create({ data });
  },

  /**
   * Tìm session chat theo ID
   * @param id ID session chat
   * @returns Session chat theo ID
   */
  findChatSessionById(id: string) {
    return prisma.chatSession.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: "asc" }, take: 30 } },
    });
  },

  /**
   * Tìm session chat cho chủ sở hữu
   * @param id ID session chat
   * @param userId ID người dùng
   * @param guestId ID khách
   * @returns Session chat cho chủ sở hữu
   */
  findChatSessionForOwner(id: string, userId?: string, guestId?: string) {
    const where: Prisma.ChatSessionWhereInput = { id };
    if (userId) where.userId = userId;
    else if (guestId) where.guestId = guestId;
    else return null;
    return prisma.chatSession.findFirst({
      where,
      include: { messages: { orderBy: { createdAt: "asc" }, take: 30 } },
    });
  },

  /**
   * Cập nhật thời gian hoạt động của session chat
   * @param id ID session chat
   * @returns Session chat đã cập nhật thời gian hoạt động
   */
  touchChatSession(id: string) {
    return prisma.chatSession.update({
      where: { id },
      data: { updatedAt: new Date() },
    });
  },

  /**
   * Tạo tin nhắn chat
   * @param data Thông tin tin nhắn chat
   * @returns Tin nhắn chat đã tạo
   */
  createChatMessage(data: {
    sessionId: string;
    role: ChatMessageRole;
    content: string;
    metadata?: Prisma.InputJsonValue;
  }) {
    return prisma.chatMessage.create({ data });
  },

  /**
   * Lấy tin nhắn chat gần đây
   * @param sessionId ID session chat
   * @param limit Số lượng tin nhắn chat
   * @returns Tin nhắn chat gần đây
   */
  getRecentMessages(sessionId: string, limit = 20) {
    return prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  },

  /**
   * Tìm tóm tắt đơn hàng của người dùng
   * @param userId ID người dùng
   * @param limit Số lượng đơn hàng
   * @returns Tóm tắt đơn hàng của người dùng
   */
  findUserOrdersSummary(userId: string, limit = 5) {
    return prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        shippingStatus: true,
        code: true,
        totalAfterDiscountAndShipping: true,
        createdAt: true,
        items: { take: 2, select: { productName: true, quantity: true } },
      },
    });
  },

  /**
   * Tìm đơn hàng của người dùng theo ID
   * @param userId ID người dùng
   * @param orderId ID đơn hàng
   * @returns Đơn hàng của người dùng theo ID
   */
  findUserOrderById(userId: string, orderId: string) {
    return prisma.order.findFirst({
      where: { id: orderId, userId },
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        shippingStatus: true,
        code: true,
        totalAfterDiscountAndShipping: true,
        createdAt: true,
        items: { select: { productName: true, quantity: true, price: true } },
      },
    });
  },
};
