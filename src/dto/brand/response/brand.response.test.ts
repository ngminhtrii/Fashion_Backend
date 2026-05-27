import { describe, expect, it } from "vitest";
import { toBrandResponse } from "./brand.response";

describe("toBrandResponse", () => {
  it("returns API fields without renaming DB columns", () => {
    const response = toBrandResponse({
      brand_id: "b1",
      name: "Nike",
      slug: "nike",
      description: "Sport",
      logo_url: null,
      logo_public_id: null,
      is_active: true,
      deleted_at: null,
      deleted_by_id: null,
      created_at: new Date("2026-01-01"),
      updated_at: new Date("2026-01-02"),
    });
    expect(response).toEqual({
      brand_id: "b1",
      name: "Nike",
      slug: "nike",
      description: "Sport",
      logo_url: null,
      logo_public_id: null,
      is_active: true,
      created_at: new Date("2026-01-01"),
      updated_at: new Date("2026-01-02"),
    });
  });
});
