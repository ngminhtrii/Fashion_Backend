interface ColorEntity {
  id: string;
  name: string;
  code: string | null;
  colors: string[];
  type: string;
  createdAt: Date;
  updatedAt: Date;
}

export const toColorDto = (color: ColorEntity) => ({
  id: color.id,
  name: color.name,
  code: color.code,
  colors: color.colors,
  type: color.type,
  createdAt: color.createdAt,
  updatedAt: color.updatedAt,
});
