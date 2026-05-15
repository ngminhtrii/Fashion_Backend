import { CategoryType } from '@prisma/client';

const SIZE_CATEGORY_TYPES: CategoryType[] = [
  'clothing',
  'footwear',
  'headwear',
  'bag',
  'belt',
];

const TYPE_LABELS: Record<CategoryType, string> = {
  clothing: 'Quần áo',
  footwear: 'Giày dép',
  headwear: 'Nón / Mũ',
  bag: 'Túi xách',
  belt: 'Thắt lưng',
};

const TYPE_ALIASES: Record<CategoryType, string[]> = {
  clothing: [
    'clothing',
    'quan ao',
    'quần áo',
    'ao',
    'áo',
    'ao nam',
    'áo nam',
    'quan nam',
    'quần nam',
    'apparel',
    'thoi trang',
    'thời trang',
  ],
  footwear: [
    'footwear',
    'giay',
    'giày',
    'dep',
    'dép',
    'giay dep',
    'giày dép',
    'shoes',
    'sneaker',
  ],
  headwear: ['headwear', 'non', 'nón', 'mu', 'mũ', 'hat', 'cap'],
  bag: ['bag', 'tui', 'túi', 'balo', 'backpack', 'phu kien', 'phụ kiện'],
  belt: ['belt', 'that lung', 'thắt lưng', 'day nit', 'dây nịt'],
};

function normalizeTypeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ');
}

/** Map category.type (free text) to Prisma Size.type enum. */
export function resolveSizeCategoryType(
  type: string | null | undefined,
  hints?: { name?: string | null; slug?: string | null },
): CategoryType | null {
  const candidates = [type, hints?.name, hints?.slug]
    .filter((v): v is string => Boolean(v?.trim()))
    .map(normalizeTypeKey);

  for (const key of candidates) {
    if (SIZE_CATEGORY_TYPES.includes(key as CategoryType)) {
      return key as CategoryType;
    }

    for (const [catType, label] of Object.entries(TYPE_LABELS) as [
      CategoryType,
      string,
    ][]) {
      if (normalizeTypeKey(label) === key) {
        return catType;
      }
    }

    for (const catType of SIZE_CATEGORY_TYPES) {
      if (TYPE_ALIASES[catType].some((alias) => normalizeTypeKey(alias) === key)) {
        return catType;
      }
    }

    for (const catType of SIZE_CATEGORY_TYPES) {
      if (
        TYPE_ALIASES[catType].some(
          (alias) => key.includes(normalizeTypeKey(alias)) || normalizeTypeKey(alias).includes(key),
        )
      ) {
        return catType;
      }
    }
  }

  return null;
}
