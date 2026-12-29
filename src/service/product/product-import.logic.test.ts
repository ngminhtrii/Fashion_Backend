import { describe, expect, it } from "vitest";
import {
  missingImportHeaders,
  normalizeImportHeader,
  validateProductImport,
  type ImportCatalogs,
  type ParsedImportRow,
} from "./product-import.logic";

const catalogs: ImportCatalogs = {
  categories: [{ id: "cat-ao", name: "Áo thun", type: "ao" }],
  brands: [{ id: "brand-1", name: "Local Brand" }],
  colors: [
    { id: "color-den", name: "Đen" },
    { id: "color-trang", name: "Trắng" },
  ],
  sizes: [
    { id: "size-m", value: "2", type: "ao" },
    { id: "size-l", value: "3", type: "ao" },
    { id: "size-quan", value: "29", type: "quan" },
  ],
  existingProductCodes: [1000],
  existingSkus: ["OLD-SKU"],
};

const row = (
  rowNumber: number,
  overrides: Partial<ParsedImportRow["values"]> = {},
): ParsedImportRow => ({
  row: rowNumber,
  values: {
    ma_san_pham: "1001",
    ten_san_pham: "Áo thun basic",
    mo_ta: "Cotton 100%",
    danh_muc: "ao thun",
    thuong_hieu: "local brand",
    mau: "Đen",
    size: "2",
    gia_ban: "350.000",
    gia_von: "150000",
    so_luong: "10",
    sku: `AT-1001-DEN-${rowNumber}`,
    phan_tram_giam: "",
    ...overrides,
  },
});

describe("product import headers", () => {
  it("nhận tiêu đề tiếng Việt có dấu", () => {
    expect(normalizeImportHeader("Mã sản phẩm")).toBe("ma_san_pham");
    expect(normalizeImportHeader("Phần trăm giảm")).toBe("phan_tram_giam");
  });

  it("báo cột bắt buộc còn thiếu", () => {
    expect(missingImportHeaders(["ma_san_pham", "ten_san_pham"])).toContain(
      "sku",
    );
  });
});

describe("validateProductImport", () => {
  it("gom hai size cùng màu thành một sản phẩm và một biến thể", () => {
    const result = validateProductImport(
      [
        row(2, { size: "2", sku: "AT-DEN-2" }),
        row(3, { size: "3", sku: "AT-DEN-3", so_luong: "0" }),
      ],
      catalogs,
    );

    expect(result.errorCount).toBe(0);
    expect(result.products).toHaveLength(1);
    expect(result.products[0]?.variants).toHaveLength(1);
    expect(result.products[0]?.variants[0]?.sizes).toEqual([
      { sizeId: "size-m", quantity: 10, sku: "AT-DEN-2" },
      { sizeId: "size-l", quantity: 0, sku: "AT-DEN-3" },
    ]);
    expect(result.products[0]?.variants[0]?.price).toBe(350000);
    expect(result.productCount).toBe(1);
    expect(result.variantCount).toBe(1);
  });

  it("tách mỗi màu thành một biến thể", () => {
    const result = validateProductImport(
      [
        row(2, { sku: "AT-DEN" }),
        row(3, { mau: "Trắng", sku: "AT-TRANG", gia_ban: "360000" }),
      ],
      catalogs,
    );

    expect(result.errorCount).toBe(0);
    expect(result.products[0]?.variants).toHaveLength(2);
    expect(result.variantCount).toBe(2);
  });

  it("chặn giá lệch trong cùng màu, mã đã có, SKU trùng và size sai loại", () => {
    const result = validateProductImport(
      [
        row(2, { ma_san_pham: "1000", sku: "NEW-1" }),
        row(3, { sku: "OLD-SKU" }),
        row(4, { sku: "AT-DEN-2", gia_ban: "400000" }),
        row(5, { sku: "AT-DEN-2" }),
        row(6, { sku: "QUAN-29", size: "29", danh_muc: "Áo thun" }),
        row(7, { ten_san_pham: "Tên khác", sku: "AT-KHAC" }),
      ],
      catalogs,
    );

    const messages = result.errors.map((error) => error.message).join("\n");
    expect(messages).toContain("Mã sản phẩm 1000 đã tồn tại");
    expect(messages).toContain("đã có trong kho");
    expect(messages).toContain("cùng giá bán");
    expect(messages).toContain("trùng với dòng");
    expect(messages).toContain("loại danh mục");
    expect(messages).toContain("cùng tên, mô tả, danh mục và thương hiệu");
    expect(result.products).toHaveLength(0);
  });
});
