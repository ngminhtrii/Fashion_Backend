import { AppError } from "../../exceptions/app-error";
import { SuccessMessages } from "../../common/constants/success-messages.vi";
import { createSlug } from "../../common/utils/slug";
import { productImportRepository } from "../../repository/product-import.repository";
import { parseProductImportWorkbook } from "./product-import.parser";
import {
  validateProductImport,
  type ImportProductDraft,
} from "./product-import.logic";
import { buildProductImportTemplate } from "./product-import.template";

export type ProductImportMode = "preview" | "commit";

const slugCandidates = (products: ImportProductDraft[]): string[] => {
  const candidates = new Set<string>();
  for (const product of products) {
    const base = createSlug(product.name) || `sp-${product.productCode}`;
    candidates.add(base);
    candidates.add(`${base}-${product.productCode}`);
    for (let index = 2; index <= 20; index += 1) {
      candidates.add(`${base}-${product.productCode}-${index}`);
    }
  }
  return [...candidates];
};

const assignSlugs = (
  products: ImportProductDraft[],
  existing: Set<string>,
): Map<number, string> => {
  const taken = new Set(existing);
  const slugs = new Map<number, string>();
  for (const product of products) {
    const base = createSlug(product.name) || `sp-${product.productCode}`;
    let slug = taken.has(base) ? `${base}-${product.productCode}` : base;
    let index = 2;
    while (taken.has(slug)) {
      slug = `${base}-${product.productCode}-${index}`;
      index += 1;
      if (index > 21) {
        throw new AppError(
          `Không tạo được đường dẫn duy nhất cho mã ${product.productCode}`,
          409,
        );
      }
    }
    taken.add(slug);
    slugs.set(product.productCode, slug);
  }
  return slugs;
};

export const productImportService = {
  buildTemplate: buildProductImportTemplate,

  async importFromBuffer(buffer: Buffer, mode: ProductImportMode) {
    const rows = await parseProductImportWorkbook(buffer);
    const catalogs = await productImportRepository.loadCatalogs();
    const codes = [
      ...new Set(
        rows
          .map((row) => Number(row.values.ma_san_pham))
          .filter(
            (code) =>
              Number.isInteger(code) && code > 0 && code <= 2_147_483_647,
          ),
      ),
    ];
    const skus = [
      ...new Set(
        rows
          .map((row) => row.values.sku?.trim() ?? "")
          .filter((sku) => sku.length > 0),
      ),
    ];
    const [existingProductCodes, existingSkus] = await Promise.all([
      productImportRepository.findExistingProductCodes(codes),
      productImportRepository.findExistingSkus(skus),
    ]);

    const validation = validateProductImport(rows, {
      ...catalogs,
      existingProductCodes,
      existingSkus,
    });

    const summary = {
      mode,
      committed: false,
      rowCount: validation.rowCount,
      productCount: validation.productCount,
      variantCount: validation.variantCount,
      skuCount: validation.skuCount,
      errorCount: validation.errorCount,
      errors: validation.errors,
    };

    if (mode === "preview" || validation.errorCount > 0) {
      return {
        data: summary,
        message:
          validation.errorCount > 0
            ? "File còn lỗi, chưa ghi sản phẩm"
            : SuccessMessages.PRODUCT_IMPORT_PREVIEW,
        statusCode: 200,
      };
    }

    const existingSlugs = await productImportRepository.findExistingSlugs(
      slugCandidates(validation.products),
    );
    const slugs = assignSlugs(validation.products, new Set(existingSlugs));
    await productImportRepository.insertAll(
      validation.products.map((product) => ({
        ...product,
        slug: slugs.get(product.productCode) ?? `sp-${product.productCode}`,
      })),
    );

    return {
      data: { ...summary, committed: true },
      message: SuccessMessages.PRODUCT_IMPORT_COMMITTED,
      statusCode: 201,
    };
  },
};
