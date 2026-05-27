import type { ColorEntity } from "../types/entities";

export const toColorDto = (color: ColorEntity) => ({
  id: color.id,
  name: color.name,
  code: color.code,
  colors: color.colors,
  type: color.type,
  createdAt: color.createdAt,
  updatedAt: color.updatedAt,
});
