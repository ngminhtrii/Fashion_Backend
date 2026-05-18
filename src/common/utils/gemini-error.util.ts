const errorMessage = (err: unknown): string =>
  (err instanceof Error ? err.message : String(err)).toLowerCase();

/** Detect Gemini / Google Generative AI quota and rate-limit failures. */
export const isGeminiQuotaOrRateLimitError = (err: unknown): boolean => {
  const msg = errorMessage(err);
  return (
    msg.includes('429') ||
    msg.includes('too many requests') ||
    msg.includes('quota') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit') ||
    msg.includes('limit: 0')
  );
};

/** Model id invalid or not supported on this API version (e.g. gemini-1.5-flash without suffix). */
export const isGeminiModelNotFoundError = (err: unknown): boolean => {
  const msg = errorMessage(err);
  return (
    msg.includes('404') ||
    msg.includes('not found') ||
    msg.includes('is not supported for generatecontent')
  );
};

/** Errors where we should try another model or degrade to rule-based fallback. */
export const isGeminiRecoverableError = (err: unknown): boolean =>
  isGeminiQuotaOrRateLimitError(err) || isGeminiModelNotFoundError(err);

/** Parse "Please retry in 14.15s" or RetryInfo retryDelay from Google error text. */
export const parseGeminiRetryDelayMs = (err: unknown, fallbackMs = 15_000): number => {
  const msg = err instanceof Error ? err.message : String(err);
  const secondsMatch = msg.match(/retry in ([\d.]+)s/i);
  if (secondsMatch) {
    return Math.min(Math.ceil(parseFloat(secondsMatch[1]) * 1000), 30_000);
  }
  const jsonDelay = msg.match(/"retryDelay":"(\d+)s"/i);
  if (jsonDelay) {
    return Math.min(parseInt(jsonDelay[1], 10) * 1000, 30_000);
  }
  return fallbackMs;
};
