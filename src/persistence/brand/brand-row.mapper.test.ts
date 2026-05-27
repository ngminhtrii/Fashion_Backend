import { describe, expect, it } from "vitest";
import { toBrandEntity } from "./brand-row.mapper";

describe("toBrandEntity", () => {
  it("maps snake_case DB row to BrandEntity", () => {
    const entity = toBrandEntity({
      brand_id: "b1",
      name: "Nike",
      slug: "nike",
      description: null,
      logo_url: "/logo.png",
      logo_public_id: "pid",
      is_active: true,
      deleted_at: null,
      deleted_by_id: null,
      created_at: new Date("2026-01-01"),
      updated_at: new Date("2026-01-02"),
    });
    expect(entity.id).toBe("b1");
    expect(entity.logoUrl).toBe("/logo.png");
    expect(entity.isActive).toBe(true);
  });
});
