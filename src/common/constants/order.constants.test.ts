import { describe, expect, it } from "vitest";
import {
  calcShippingFee,
  DEFAULT_SHIPPING_FEE,
  FREE_SHIPPING_MIN_ORDER,
} from "./order.constants";

describe("calcShippingFee", () => {
  it("charges default fee below free-shipping threshold", () => {
    expect(calcShippingFee(0)).toBe(DEFAULT_SHIPPING_FEE);
    expect(calcShippingFee(FREE_SHIPPING_MIN_ORDER - 1)).toBe(
      DEFAULT_SHIPPING_FEE,
    );
  });

  it("is free at or above threshold", () => {
    expect(calcShippingFee(FREE_SHIPPING_MIN_ORDER)).toBe(0);
    expect(calcShippingFee(FREE_SHIPPING_MIN_ORDER + 50_000)).toBe(0);
  });
});