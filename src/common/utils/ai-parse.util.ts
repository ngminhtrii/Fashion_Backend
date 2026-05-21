/**
 * lấy json object từ text của gemini
 * @param raw - text của gemini
 * @returns json object
 */
export const extractJsonObject = (raw: string): unknown => {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced?.[1] ?? trimmed).trim();
  return JSON.parse(candidate);
};

/**
 * chọn id sản phẩm hợp lệ từ id yêu cầu
 * @param requestedIds - id yêu cầu
 * @param allowedIds - id cho phép
 * @param limit - giới hạn số lượng id
 * @returns id sản phẩm hợp lệ
 */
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
 * xóa ID khỏi lý do gợi ý để hiển thị cho khách hàng.
 * @param reason - lý do gợi ý
 * @returns lý do gợi ý không chứa ID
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
