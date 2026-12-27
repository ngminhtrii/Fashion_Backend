import { describe, expect, it } from "vitest";
import { AppError } from "../../exceptions/app-error";
import { ORDER_STATUS } from "../../common/constants/order-status";
import {
  assertCanAdminConfirmOrder,
  assertOrderStatusTransition,
  assertPaymentStatusTransition,
  paymentStatusForDelivered,
} from "./order-status-transitions";

describe("assertOrderStatusTransition", () => {
  it("allows pending → confirmed", () => {
    expect(() =>
      assertOrderStatusTransition(ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED),
    ).not.toThrow();
  });

  it("rejects delivered → pending", () => {
    expect(() =>
      assertOrderStatusTransition(ORDER_STATUS.DELIVERED, ORDER_STATUS.PENDING),
    ).toThrow(AppError);
  });
});

describe("assertPaymentStatusTransition", () => {
  it("allows unpaid → paid", () => {
    expect(() =>
      assertPaymentStatusTransition("unpaid", "paid"),
    ).not.toThrow();
  });

  it("no-op when status unchanged", () => {
    expect(() => assertPaymentStatusTransition("paid", "paid")).not.toThrow();
  });

  it("rejects paid → unpaid", () => {
    expect(() =>
      assertPaymentStatusTransition("paid", "unpaid"),
    ).toThrow(AppError);
  });
});

describe("assertCanAdminConfirmOrder", () => {
  it("allows COD pending unpaid", () => {
    expect(() =>
      assertCanAdminConfirmOrder({
        paymentMethod: "cod",
        paymentStatus: "unpaid",
        orderStatus: ORDER_STATUS.PENDING,
      }),
    ).not.toThrow();
  });

  it("rejects VNPay not paid", () => {
    expect(() =>
      assertCanAdminConfirmOrder({
        paymentMethod: "vnpay",
        paymentStatus: "pending",
        orderStatus: ORDER_STATUS.PENDING,
      }),
    ).toThrow(AppError);
  });

  it("rejects non-pending order", () => {
    expect(() =>
      assertCanAdminConfirmOrder({
        paymentMethod: "cod",
        paymentStatus: "unpaid",
        orderStatus: ORDER_STATUS.CONFIRMED,
      }),
    ).toThrow(AppError);
  });
});

describe("paymentStatusForDelivered", () => {
  it("marks COD unpaid as paid on delivery", () => {
    expect(paymentStatusForDelivered("cod", "unpaid")).toBe("paid");
  });

  it("keeps VNPay paid on delivery", () => {
    expect(paymentStatusForDelivered("vnpay", "paid")).toBe("paid");
  });

  it("rejects VNPay unpaid at delivery", () => {
    expect(() => paymentStatusForDelivered("vnpay", "unpaid")).toThrow(
      AppError,
    );
  });
});