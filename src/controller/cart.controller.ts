import { Response, NextFunction } from "express";
import { z } from "zod";
import { Decimal } from "@prisma/client/runtime/library";
import prisma from "../config/database";
import { readPathParam } from "../common/utils/request";
import { successResponse, errorResponse } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";

const getOrCreateCart = async (userId: string) => {
  let cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId } });
  }
  return cart;
};

const populateCart = (cartId: string) =>
  prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      items: {
        include: {
          variant: {
            include: {
              color: true,
              product: { select: { id: true, name: true, slug: true } },
              images: { where: { isMain: true }, take: 1 },
            },
          },
          size: true,
        },
        orderBy: { id: "asc" },
      },
    },
  });

export const getCart = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const cart = await getOrCreateCart(req.user!.id);
    const populated = await populateCart(cart.id);
    successResponse(res, populated, "Cart retrieved");
  } catch (err) {
    next(err);
  }
};

const addItemSchema = z.object({
  variantId: z.string().min(1),
  sizeId: z.string().min(1),
  quantity: z.number().int().min(1),
});

export const addItem = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { variantId, sizeId, quantity } = addItemSchema.parse(req.body);
    const userId = req.user!.id;

    const variant = await prisma.variant.findFirst({
      where: { id: variantId, isActive: true, deletedAt: null },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            images: { where: { isMain: true }, take: 1 },
          },
        },
        images: { where: { isMain: true }, take: 1 },
      },
    });
    if (!variant) {
      errorResponse(res, "Variant not found or inactive", 404);
      return;
    }

    const variantSize = await prisma.variantSize.findUnique({
      where: { variantId_sizeId: { variantId, sizeId } },
    });
    if (!variantSize) {
      errorResponse(res, "Size not available for this variant", 404);
      return;
    }
    if (variantSize.quantity < quantity) {
      errorResponse(res, `Only ${variantSize.quantity} items available`, 400);
      return;
    }

    const cart = await getOrCreateCart(userId);

    const existing = await prisma.cartItem.findUnique({
      where: {
        cartId_variantId_sizeId: { cartId: cart.id, variantId, sizeId },
      },
    });

    const productName = variant.product.name;
    const image =
      variant.images[0]?.url || variant.product.images[0]?.url || "";
    const price = variant.price;

    if (existing) {
      const newQty = existing.quantity + quantity;
      if (variantSize.quantity < newQty) {
        errorResponse(res, `Only ${variantSize.quantity} items available`, 400);
        return;
      }
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: newQty, price },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId,
          sizeId,
          quantity,
          price,
          productName,
          image,
        },
      });
    }

    const populated = await populateCart(cart.id);
    successResponse(res, populated, "Item added to cart", 201);
  } catch (err) {
    next(err);
  }
};

export const updateItem = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const itemId = readPathParam(req.params.itemId, "item id");
    const { quantity } = z
      .object({ quantity: z.number().int().min(1) })
      .parse(req.body);

    const cart = await prisma.cart.findUnique({
      where: { userId: req.user!.id },
    });
    if (!cart) {
      errorResponse(res, "Cart not found", 404);
      return;
    }

    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
    });
    if (!item) {
      errorResponse(res, "Cart item not found", 404);
      return;
    }

    const variantSize = await prisma.variantSize.findUnique({
      where: {
        variantId_sizeId: { variantId: item.variantId, sizeId: item.sizeId },
      },
    });

    if (!variantSize || variantSize.quantity < quantity) {
      errorResponse(
        res,
        `Only ${variantSize?.quantity || 0} items available`,
        400,
      );
      return;
    }

    await prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });

    const populated = await populateCart(cart.id);
    successResponse(res, populated, "Cart updated");
  } catch (err) {
    next(err);
  }
};

export const removeItem = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const itemId = readPathParam(req.params.itemId, "item id");
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user!.id },
    });
    if (!cart) {
      errorResponse(res, "Cart not found", 404);
      return;
    }

    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
    });
    if (!item) {
      errorResponse(res, "Cart item not found", 404);
      return;
    }

    await prisma.cartItem.delete({ where: { id: itemId } });
    const populated = await populateCart(cart.id);
    successResponse(res, populated, "Item removed");
  } catch (err) {
    next(err);
  }
};

export const clearCart = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user!.id },
    });
    if (!cart) {
      errorResponse(res, "Cart not found", 404);
      return;
    }

    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    successResponse(res, null, "Cart cleared");
  } catch (err) {
    next(err);
  }
};

export const toggleSelectItem = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const itemId = readPathParam(req.params.itemId, "item id");
    const { isSelected } = z
      .object({ isSelected: z.boolean() })
      .parse(req.body);

    const cart = await prisma.cart.findUnique({
      where: { userId: req.user!.id },
    });
    if (!cart) {
      errorResponse(res, "Cart not found", 404);
      return;
    }

    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
    });
    if (!item) {
      errorResponse(res, "Cart item not found", 404);
      return;
    }

    await prisma.cartItem.update({
      where: { id: itemId },
      data: { isSelected },
    });
    successResponse(res, null, "Selection updated");
  } catch (err) {
    next(err);
  }
};

export const selectAllItems = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { isSelected } = z
      .object({ isSelected: z.boolean() })
      .parse(req.body);

    const cart = await prisma.cart.findUnique({
      where: { userId: req.user!.id },
    });
    if (!cart) {
      errorResponse(res, "Cart not found", 404);
      return;
    }

    await prisma.cartItem.updateMany({
      where: { cartId: cart.id },
      data: { isSelected },
    });
    successResponse(
      res,
      null,
      `All items ${isSelected ? "selected" : "deselected"}`,
    );
  } catch (err) {
    next(err);
  }
};

const applyCouponDiscount = (
  subTotal: number,
  coupon: { type: string; value: Decimal; maxDiscount: Decimal | null },
): number => {
  let discount = 0;
  if (coupon.type === "percent") {
    discount = (subTotal * Number(coupon.value)) / 100;
    if (coupon.maxDiscount) {
      discount = Math.min(discount, Number(coupon.maxDiscount));
    }
  } else {
    discount = Number(coupon.value);
  }
  return Math.min(discount, subTotal);
};

export const previewOrder = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { couponCode } = z
      .object({ couponCode: z.string().optional() })
      .parse(req.body);
    const userId = req.user!.id;

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          where: { isSelected: true },
          include: {
            variant: { select: { price: true, percentDiscount: true } },
            size: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      errorResponse(res, "No selected items in cart", 400);
      return;
    }

    const subTotal = cart.items.reduce(
      (acc: number, item: any) => acc + Number(item.price) * item.quantity,
      0,
    );
    const shippingFee = 30000;
    let discount = 0;
    let couponInfo = null;

    if (couponCode) {
      const coupon = await prisma.coupon.findFirst({
        where: {
          code: couponCode,
          status: "active",
          startDate: { lte: new Date() },
          endDate: { gte: new Date() },
        },
      });

      if (!coupon) {
        errorResponse(res, "Invalid or expired coupon", 400);
        return;
      }
      if (Number(coupon.minOrderValue) > subTotal) {
        errorResponse(
          res,
          `Minimum order value is ${coupon.minOrderValue}`,
          400,
        );
        return;
      }

      discount = applyCouponDiscount(subTotal, coupon);
      couponInfo = {
        id: coupon.id,
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        maxDiscount: coupon.maxDiscount,
        discount,
      };
    }

    const total = subTotal + shippingFee - discount;

    successResponse(
      res,
      {
        items: cart.items,
        subTotal,
        shippingFee,
        discount,
        total,
        coupon: couponInfo,
      },
      "Order preview",
    );
  } catch (err) {
    next(err);
  }
};
