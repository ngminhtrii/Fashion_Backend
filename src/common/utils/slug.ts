import slugify from "slugify";
import prisma from "../../config/database";

export const createSlug = (text: string): string => {
  return slugify(text, {
    lower: true,
    strict: true,
    locale: "vi",
  });
};

export const generateUniqueSlug = async (
  text: string,
  model: "brand" | "category" | "product",
  excludeId?: string,
): Promise<string> => {
  const baseSlug = createSlug(text);
  let slug = baseSlug;
  let counter = 1;

  while (true) {
    let existing: { id: string } | null = null;

    if (model === "brand") {
      existing = await prisma.brand.findUnique({
        where: { slug },
        select: { id: true },
      });
    } else if (model === "category") {
      existing = await prisma.category.findUnique({
        where: { slug },
        select: { id: true },
      });
    } else if (model === "product") {
      existing = await prisma.product.findUnique({
        where: { slug },
        select: { id: true },
      });
    }

    if (!existing || (excludeId && existing.id === excludeId)) {
      return slug;
    }

    slug = `${baseSlug}-${counter}`;
    counter++;
  }
};
