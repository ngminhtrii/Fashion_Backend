import { pool } from "../../config/database";
import { buildFitAssessment, ConsultationSizeRow } from "../../common/utils/size-fit.util";

export type ChatPageContext = {
  productId: string;
  productName?: string;
  selectedSizeId?: string;
  selectedSizeLabel?: string;
};

type ProductConsultationPayload = {
  product: {
    id: string;
    name: string;
    slug: string;
    category: string;
    categoryType: string;
    brand: string;
    gender: string | null;
    fits: string[];
    styles: string[];
    sizes: ConsultationSizeRow[];
  };
  fitAssessment: ReturnType<typeof buildFitAssessment>;
};

export const productConsultationService = {
  async loadForChat(
    pageContext: ChatPageContext,
    userMessage: string,
  ): Promise<ProductConsultationPayload | null> {
    const productId = pageContext.productId?.trim();
    if (!productId) return null;

    const row = await pool
      .query<{
        id: string;
        name: string;
        slug: string;
        gender: string | null;
        fits: string[] | null;
        styles: string[] | null;
        categoryName: string;
        categoryType: string;
        brandName: string;
      }>(
        `SELECT p.product_id AS "id", p.name, p.slug, p.gender,
                p.fits, p.styles,
                cat.name AS "categoryName", cat.type AS "categoryType",
                br.name AS "brandName"
         FROM product p
         JOIN category cat ON p.category_id = cat.category_id
         JOIN brand br ON p.brand_id = br.brand_id
         WHERE p.product_id = $1 AND p.deleted_at IS NULL AND p.is_active = true
         LIMIT 1`,
        [productId],
      )
      .then((r) => r.rows[0]);

    if (!row) return null;

    const sizeRows = await pool
      .query<{
        sizeId: string;
        sizeValue: number;
        sizeDescription: string | null;
        stock: number;
      }>(
        `SELECT s.size_id AS "sizeId", s.value AS "sizeValue",
                s.description AS "sizeDescription",
                COALESCE(SUM(vs.quantity), 0)::int AS stock
         FROM variant v
         JOIN variant_size vs ON vs.variant_id = v.variant_id
         JOIN size s ON s.size_id = vs.size_id
         WHERE v.product_id = $1
           AND v.deleted_at IS NULL AND v.is_active = true
         GROUP BY s.size_id, s.value, s.description, s.type
         ORDER BY s.value ASC`,
        [productId],
      )
      .then((r) => r.rows);

    const sizes: ConsultationSizeRow[] = sizeRows.map((s) => ({
      sizeId: s.sizeId,
      label: String(s.sizeValue),
      description: s.sizeDescription,
      stock: s.stock,
    }));

    const fitAssessment = buildFitAssessment({
      message: userMessage,
      productName: pageContext.productName ?? row.name,
      productFits: row.fits ?? [],
      sizes,
      selectedSizeLabel: pageContext.selectedSizeLabel,
    });

    return {
      product: {
        id: row.id,
        name: row.name,
        slug: row.slug,
        category: row.categoryName,
        categoryType: row.categoryType,
        brand: row.brandName,
        gender: row.gender,
        fits: row.fits ?? [],
        styles: row.styles ?? [],
        sizes,
      },
      fitAssessment,
    };
  },
};