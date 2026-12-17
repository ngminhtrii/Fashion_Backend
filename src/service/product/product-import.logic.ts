export const PRODUCT_IMPORT_MAX_ROWS = 2000;
export const PRODUCT_IMPORT_MAX_ERRORS = 200;
export const PRODUCT_IMPORT_MAX_BYTES = 5 * 1024 * 1024;

export const PRODUCT_IMPORT_HEADER_KEYS = [
  "ma_san_pham",
  "ten_san_pham",
  "mo_ta",
  "danh_muc",
  "thuong_hieu",
  "mau",
  "size",
  "gia_ban",
  "gia_von",
  "so_luong",
  "sku",
  "phan_tram_giam",
] as const;

export type ProductImportHeaderKey = (typeof PRODUCT_IMPORT_HEADER_KEYS)[number];

const REQUIRED_HEADERS: ProductImportHeaderKey[] = [
  "ma_san_pham",
  "ten_san_pham",
  "mo_ta",
  "danh_muc",
  "thuong_hieu",
  "mau",
  "size",
  "gia_ban",
  "gia_von",
  "so_luong",
  "sku",
];

export type ImportRowError = {
  row: number;
  field: string;
  message: string;
};

export type ParsedImportRow = {
  row: number;
  values: Partial<Record<ProductImportHeaderKey, string>>;
};

export type ImportCatalogs = {
  categories: { id: string; name: string; type: string }[];
  brands: { id: string; name: string }[];
  colors: { id: string; name: string }[];
  sizes: { id: string; value: number; type: string }[];
  existingProductCodes: number[];
  existingSkus: string[];
};

export type ImportVariantSizeDraft = {
  sizeId: string;
  quantity: number;
  sku: string;
};

export type ImportVariantDraft = {
  colorId: string;
  price: number;
  costPrice: number;
  percentDiscount: number;
  sizes: ImportVariantSizeDraft[];
};

export type ImportProductDraft = {
  productCode: number;
  name: string;
  description: string;
  categoryId: string;
  brandId: string;
  variants: ImportVariantDraft[];
};

export type ProductImportValidation = {
  rowCount: number;
  productCount: number;
  variantCount: number;
  skuCount: number;
  errorCount: number;
  errors: ImportRowError[];
  products: ImportProductDraft[];
};

type NameHit<T> = { item: T } | { ambiguous: true };

const FIELD_LABEL: Record<ProductImportHeaderKey, string> = {
  ma_san_pham: "ma_san_pham",
  ten_san_pham: "ten_san_pham",
  mo_ta: "mo_ta",
  danh_muc: "danh_muc",
  thuong_hieu: "thuong_hieu",
  mau: "mau",
  size: "size",
  gia_ban: "gia_ban",
  gia_von: "gia_von",
  so_luong: "so_luong",
  sku: "sku",
  phan_tram_giam: "phan_tram_giam",
};

export const foldLookupName = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export const normalizeImportHeader = (value: string): string =>
  foldLookupName(value).replace(/ /g, "_");

export const missingImportHeaders = (
  headers: string[],
): ProductImportHeaderKey[] => {
  const present = new Set(headers);
  return REQUIRED_HEADERS.filter((key) => !present.has(key));
};

const pushError = (
  errors: ImportRowError[],
  row: number,
  field: string,
  message: string,
) => {
  errors.push({ row, field, message });
};

const parseInteger = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value)) return null;
  return value;
};

const parseMoney = (raw: string): number | null => {
  const compact = raw.trim().replace(/\s/g, "");
  if (!compact) return null;
  let normalized = compact;
  if (/^\d{1,3}(\.\d{3})+$/.test(compact)) {
    normalized = compact.replace(/\./g, "");
  } else if (/^\d{1,3}(,\d{3})+$/.test(compact)) {
    normalized = compact.replace(/,/g, "");
  }
  if (!/^\d+$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isSafeInteger(value) || value <= 0 || value > 999_999_999_999) {
    return null;
  }
  return value;
};

const parseQuantity = (raw: string): number | null => {
  const value = parseInteger(raw.trim());
  if (value === null || value < 0) return null;
  return value;
};

const parsePercent = (raw: string): number | null => {
  const trimmed = raw.trim().replace(/%$/, "");
  if (!trimmed) return 0;
  const value = parseInteger(trimmed);
  if (value === null || value > 100) return null;
  return value;
};

const parseProductCode = (raw: string): number | null => {
  const value = parseInteger(raw.trim());
  if (value === null || value <= 0 || value > 2_147_483_647) return null;
  return value;
};

const parseSku = (raw: string): string | null => {
  const sku = raw.trim();
  if (!sku || sku.length > 64) return null;
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(sku)) return null;
  return sku;
};

const indexByName = <T extends { name: string }>(
  items: T[],
): Map<string, NameHit<T>> => {
  const map = new Map<string, NameHit<T>>();
  for (const item of items) {
    const key = foldLookupName(item.name);
    if (!key) continue;
    const current = map.get(key);
    if (!current) {
      map.set(key, { item });
      continue;
    }
    if ("item" in current && current.item !== item) {
      map.set(key, { ambiguous: true });
    }
  }
  return map;
};

type ResolvedRow = {
  row: number;
  productCode: number;
  name: string;
  description: string;
  categoryId: string;
  categoryType: string;
  brandId: string;
  colorId: string;
  colorKey: string;
  sizeValue: number;
  sizeId: string;
  price: number;
  costPrice: number;
  quantity: number;
  sku: string;
  skuKey: string;
  percentDiscount: number;
};

export const validateProductImport = (
  rows: ParsedImportRow[],
  catalogs: ImportCatalogs,
): ProductImportValidation => {
  const errors: ImportRowError[] = [];
  const categoryIndex = indexByName(catalogs.categories);
  const brandIndex = indexByName(catalogs.brands);
  const colorIndex = indexByName(catalogs.colors);
  const sizeIndex = new Map<string, NameHit<{ id: string }>>();

  for (const size of catalogs.sizes) {
    const key = `${foldLookupName(size.type)}|${size.value}`;
    const current = sizeIndex.get(key);
    if (!current) {
      sizeIndex.set(key, { item: { id: size.id } });
    } else if ("item" in current) {
      sizeIndex.set(key, { ambiguous: true });
    }
  }

  const existingCodes = new Set(catalogs.existingProductCodes);
  const existingSkus = new Set(
    catalogs.existingSkus.map((sku) => sku.trim().toLowerCase()),
  );

  const resolved: ResolvedRow[] = [];
  const productCodes = new Set<number>();
  const variantKeys = new Set<string>();

  for (const source of rows) {
    const read = (key: ProductImportHeaderKey) => source.values[key]?.trim() ?? "";
    const rowErrors: ImportRowError[] = [];
    const fail = (field: ProductImportHeaderKey, message: string) =>
      pushError(rowErrors, source.row, FIELD_LABEL[field], message);

    const productCode = parseProductCode(read("ma_san_pham"));
    if (productCode === null) {
      fail("ma_san_pham", "Mã sản phẩm phải là số nguyên dương");
    } else {
      productCodes.add(productCode);
    }

    const name = read("ten_san_pham");
    if (name.length < 2 || name.length > 200) {
      fail("ten_san_pham", "Tên sản phẩm cần từ 2 đến 200 ký tự");
    }

    const description = read("mo_ta");
    if (!description || description.length > 5000) {
      fail("mo_ta", "Mô tả là bắt buộc và không quá 5000 ký tự");
    }

    const categoryName = read("danh_muc");
    const categoryHit = categoryIndex.get(foldLookupName(categoryName));
    let categoryId = "";
    let categoryType = "";
    if (!categoryName) {
      fail("danh_muc", "Danh mục là bắt buộc");
    } else if (!categoryHit) {
      fail("danh_muc", `Không tìm thấy danh mục "${categoryName}"`);
    } else if ("ambiguous" in categoryHit) {
      fail("danh_muc", `Tên danh mục "${categoryName}" không duy nhất`);
    } else {
      categoryId = categoryHit.item.id;
      categoryType = categoryHit.item.type;
    }

    const brandName = read("thuong_hieu");
    const brandHit = brandIndex.get(foldLookupName(brandName));
    let brandId = "";
    if (!brandName) {
      fail("thuong_hieu", "Thương hiệu là bắt buộc");
    } else if (!brandHit) {
      fail("thuong_hieu", `Không tìm thấy thương hiệu "${brandName}"`);
    } else if ("ambiguous" in brandHit) {
      fail("thuong_hieu", `Tên thương hiệu "${brandName}" không duy nhất`);
    } else {
      brandId = brandHit.item.id;
    }

    const colorName = read("mau");
    const colorHit = colorIndex.get(foldLookupName(colorName));
    let colorId = "";
    if (!colorName) {
      fail("mau", "Màu là bắt buộc");
    } else if (!colorHit) {
      fail("mau", `Không tìm thấy màu "${colorName}"`);
    } else if ("ambiguous" in colorHit) {
      fail("mau", `Tên màu "${colorName}" không duy nhất`);
    } else {
      colorId = colorHit.item.id;
    }

    const sizeValue = parseInteger(read("size"));
    let sizeId = "";
    if (sizeValue === null) {
      fail("size", "Size phải là số nguyên đã có trong hệ thống");
    } else if (categoryType) {
      const sizeHit = sizeIndex.get(
        `${foldLookupName(categoryType)}|${sizeValue}`,
      );
      if (!sizeHit) {
        fail(
          "size",
          `Không có size ${sizeValue} cho loại danh mục "${categoryType}"`,
        );
      } else if ("ambiguous" in sizeHit) {
        fail("size", `Size ${sizeValue} bị trùng trong loại "${categoryType}"`);
      } else {
        sizeId = sizeHit.item.id;
      }
    }

    const price = parseMoney(read("gia_ban"));
    if (price === null) fail("gia_ban", "Giá bán phải là số nguyên lớn hơn 0");

    const costPrice = parseMoney(read("gia_von"));
    if (costPrice === null) {
      fail("gia_von", "Giá vốn phải là số nguyên lớn hơn 0");
    }

    const quantity = parseQuantity(read("so_luong"));
    if (quantity === null) {
      fail("so_luong", "Số lượng phải là số nguyên từ 0 trở lên");
    }

    const sku = parseSku(read("sku"));
    if (!sku) {
      fail("sku", "SKU là bắt buộc, tối đa 64 ký tự, gồm chữ, số, dấu . _ - /");
    }

    const percentDiscount = parsePercent(read("phan_tram_giam"));
    if (percentDiscount === null) {
      fail("phan_tram_giam", "Phần trăm giảm phải từ 0 đến 100");
    }

    errors.push(...rowErrors);
    if (
      rowErrors.length > 0 ||
      productCode === null ||
      price === null ||
      costPrice === null ||
      quantity === null ||
      sizeValue === null ||
      percentDiscount === null ||
      !sku ||
      !categoryId ||
      !brandId ||
      !colorId ||
      !sizeId
    ) {
      continue;
    }

    productCodes.add(productCode);
    variantKeys.add(`${productCode}|${foldLookupName(colorName)}`);
    resolved.push({
      row: source.row,
      productCode,
      name,
      description,
      categoryId,
      categoryType,
      brandId,
      colorId,
      colorKey: foldLookupName(colorName),
      sizeValue,
      sizeId,
      price,
      costPrice,
      quantity,
      sku,
      skuKey: sku.toLowerCase(),
      percentDiscount,
    });
  }

  const seenSku = new Map<string, number>();
  const productFirst = new Map<number, ResolvedRow>();
  const colorFirst = new Map<string, ResolvedRow>();
  const sizeSeen = new Set<string>();

  for (const row of resolved) {
    const previousSkuRow = seenSku.get(row.skuKey);
    if (previousSkuRow !== undefined) {
      pushError(
        errors,
        row.row,
        "sku",
        `SKU "${row.sku}" trùng với dòng ${previousSkuRow}`,
      );
    } else if (existingSkus.has(row.skuKey)) {
      pushError(errors, row.row, "sku", `SKU "${row.sku}" đã có trong kho`);
    } else {
      seenSku.set(row.skuKey, row.row);
    }

    const product = productFirst.get(row.productCode);
    if (!product) {
      productFirst.set(row.productCode, row);
      if (existingCodes.has(row.productCode)) {
        pushError(
          errors,
          row.row,
          "ma_san_pham",
          `Mã sản phẩm ${row.productCode} đã tồn tại`,
        );
      }
    } else if (
      product.name !== row.name ||
      product.description !== row.description ||
      product.categoryId !== row.categoryId ||
      product.brandId !== row.brandId
    ) {
      pushError(
        errors,
        row.row,
        "ma_san_pham",
        `Các dòng mã ${row.productCode} phải cùng tên, mô tả, danh mục và thương hiệu`,
      );
    }

    const colorKey = `${row.productCode}|${row.colorKey}`;
    const color = colorFirst.get(colorKey);
    if (!color) {
      colorFirst.set(colorKey, row);
    } else if (
      color.price !== row.price ||
      color.costPrice !== row.costPrice ||
      color.percentDiscount !== row.percentDiscount
    ) {
      pushError(
        errors,
        row.row,
        "gia_ban",
        `Cùng mã ${row.productCode} và cùng màu phải cùng giá bán, giá vốn và phần trăm giảm`,
      );
    }

    const sizeKey = `${colorKey}|${row.sizeValue}`;
    if (sizeSeen.has(sizeKey)) {
      pushError(
        errors,
        row.row,
        "size",
        `Size ${row.sizeValue} bị lặp trong cùng màu của mã ${row.productCode}`,
      );
    } else {
      sizeSeen.add(sizeKey);
    }
  }

  const products: ImportProductDraft[] = [];
  if (errors.length === 0) {
    const byProduct = new Map<number, ImportProductDraft>();
    for (const row of resolved) {
      let product = byProduct.get(row.productCode);
      if (!product) {
        product = {
          productCode: row.productCode,
          name: row.name,
          description: row.description,
          categoryId: row.categoryId,
          brandId: row.brandId,
          variants: [],
        };
        byProduct.set(row.productCode, product);
        products.push(product);
      }
      let variant = product.variants.find((item) => item.colorId === row.colorId);
      if (!variant) {
        variant = {
          colorId: row.colorId,
          price: row.price,
          costPrice: row.costPrice,
          percentDiscount: row.percentDiscount,
          sizes: [],
        };
        product.variants.push(variant);
      }
      variant.sizes.push({
        sizeId: row.sizeId,
        quantity: row.quantity,
        sku: row.sku,
      });
    }
  }

  const skuCount = rows.filter((row) => row.values.sku?.trim()).length;

  return {
    rowCount: rows.length,
    productCount: productCodes.size,
    variantCount: variantKeys.size,
    skuCount,
    errorCount: errors.length,
    errors: errors.slice(0, PRODUCT_IMPORT_MAX_ERRORS),
    products,
  };
};
