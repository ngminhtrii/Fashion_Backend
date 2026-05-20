/**
 * Extract JSON object from Gemini text (may include markdown fences).
 */
export const extractJsonObject = (raw: string): unknown => {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced?.[1] ?? trimmed).trim();
  return JSON.parse(candidate);
};

export const pickValidProductIds = (
  requestedIds: string[],
  allowedIds: Set<string>,
  limit: number,
): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of requestedIds) {
    if (!allowedIds.has(id) || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
    if (result.length >= limit) break;
  }
  return result;
};

/**
 * Remove internal code/ID from recommendation reason for display to customers.
 */
export const sanitizeRecommendationReason = (reason: string): string =>
  reason
    .replace(/\s*\(id\s*:\s*[^)]+\)/gi, "")
    .replace(/\s*\(productId\s*:\s*[^)]+\)/gi, "")
    .replace(/\s*\(mã\s*:\s*[^)]+\)/gi, "")
    .replace(/,?\s*id\s*:\s*["']?[\w-]+["']?/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.])/g, "$1")
    .trim();
