import type { CategoryType } from "../constants/domain-values";

export const SIZE_CATEGORY_TYPES = [
  "clothing",
  "footwear",
  "headwear",
  "bag",
  "belt",
] as const satisfies readonly CategoryType[];

export type SizeCategoryType = (typeof SIZE_CATEGORY_TYPES)[number];
