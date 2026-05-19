/**
 * Sanitize user/AI keywords for full text search
 */
export const sanitizeFullTextQuery = (raw: string): string => {
  const cleaned = raw
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.slice(0, 200);
};

export const isFullTextQueryValid = (query: string): boolean =>
  query.length >= 2 && /\p{L}/u.test(query);

/**
 * Compute metadata overlap score
 */
export const computeMetadataOverlapScore = (
  productValues: string[],
  filterValues: string[],
): number => {
  if (!filterValues.length || !productValues.length) return 0;
  const productSet = new Set(productValues.map((v) => v.toLowerCase()));
  let hits = 0;
  for (const f of filterValues) {
    if (productSet.has(f.toLowerCase())) hits += 1;
  }
  return hits / filterValues.length;
};

/**
 * Merge search scores
 */
export const mergeSearchScores = (
  metadataScore: number,
  textScore: number,
  rating: number,
): number => metadataScore * 2 + textScore * 1.5 + rating * 0.05;
