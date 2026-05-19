/** Strip common XSS vectors from markdown/HTML before persist. */
export const sanitizeArticleContent = (raw: string): string => {
  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
};

/** Basic prompt-injection guard for user topic fields. */
export const sanitizePromptInput = (raw: string, maxLen = 500): string => {
  return raw
    .replace(/ignore\s+(all\s+)?(previous|above)\s+instructions/gi, '')
    .replace(/system\s*:/gi, '')
    .slice(0, maxLen)
    .trim();
};
