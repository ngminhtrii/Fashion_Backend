import slugify from "slugify";
import { pool } from "../../config/database";
import { ErrorMessages } from "../constants/error-messages.vi";
import { SLUG_MODEL, type SlugModel } from "../constants/slug.constants";
import { AppError } from "../../exceptions/app-error";

export {
  SLUG_MODEL,
  SLUG_MODELS,
  type SlugModel,
} from "../constants/slug.constants";

/**
 * tạo slug từ text
 */
export const createSlug = (text: string): string => {
  return slugify(text, {
    lower: true,
    strict: true,
    locale: "vi",
  });
};

const findRecordBySlug = async (
  slug: string,
  model: SlugModel,
): Promise<{ id: string } | null> => {
  let sql: string;
  let idCol: string;
  if (model === SLUG_MODEL.BRAND) {
    sql = `SELECT brand_id AS "id" FROM brand WHERE slug = $1 LIMIT 1`;
    idCol = "brand_id";
  } else if (model === SLUG_MODEL.CATEGORY) {
    sql = `SELECT category_id AS "id" FROM category WHERE slug = $1 LIMIT 1`;
    idCol = "category_id";
  } else if (model === SLUG_MODEL.PRODUCT_SET) {
    sql = `SELECT product_set_id AS "id" FROM product_set WHERE slug = $1 LIMIT 1`;
    idCol = "product_set_id";
  } else {
    sql = `SELECT product_id AS "id" FROM product WHERE slug = $1 LIMIT 1`;
    idCol = "product_id";
  }
  void idCol;
  const result = await pool.query<{ id: string }>(sql, [slug]);
  return result.rows[0] ?? null;
};

/**
 * kiểm tra xem slug đã tồn tại chưa
 */
export const slugExists = async (
  slug: string,
  model: SlugModel,
): Promise<boolean> => {
  return (await findRecordBySlug(slug, model)) !== null;
};

/**
 * tạo slug từ name
 */
export const generateSlugFromName = async (
  name: string,
  model: SlugModel,
): Promise<string> => {
  const slug = createSlug(name.trim());

  if (await slugExists(slug, model)) {
    throw new AppError(ErrorMessages.SLUG_EXISTS, 409);
  }

  return slug;
};
