import slugify from "slugify";
import prisma from "../../config/database";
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
 * @param text - text
 * @returns slug
 */
export const createSlug = (text: string): string => {
  return slugify(text, {
    lower: true,
    strict: true,
    locale: "vi",
  });
};

/**
 * tìm bản ghi theo slug
 * @param slug - slug
 * @param model - model
 * @returns { id: string } | null
 */
const findRecordBySlug = async (
  slug: string,
  model: SlugModel,
): Promise<{ id: string } | null> => {
  if (model === SLUG_MODEL.BRAND) {
    return prisma.brand.findUnique({ where: { slug }, select: { id: true } });
  }
  if (model === SLUG_MODEL.CATEGORY) {
    return prisma.category.findUnique({
      where: { slug },
      select: { id: true },
    });
  }
  return prisma.product.findUnique({ where: { slug }, select: { id: true } });
};

/**
 * kiểm tra xem slug đã tồn tại chưa
 * @param slug - slug
 * @param model - model
 * @returns boolean
 */
export const slugExists = async (
  slug: string,
  model: SlugModel,
): Promise<boolean> => {
  return (await findRecordBySlug(slug, model)) !== null;
};

/**
 * tạo slug từ name
 * @param name - name
 * @param model - model
 * @returns slug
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
