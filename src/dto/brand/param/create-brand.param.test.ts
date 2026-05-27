import { describe, expect, it } from "vitest";
import { toCreateBrandParam } from "./create-brand.param";

describe("toCreateBrandParam", () => {
  it("binds defaults for logo and isActive", () => {
    expect(
      toCreateBrandParam({
        name: "Nike",
        slug: "nike",
        description: null,
      }),
    ).toEqual({
      name: "Nike",
      slug: "nike",
      description: null,
      logoUrl: null,
      logoPublicId: null,
      isActive: true,
    });
  });
});
