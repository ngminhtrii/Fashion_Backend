function parseRateLimitEnabled(): boolean {
  const raw = process.env.RATE_LIMIT_ENABLED?.trim().toLowerCase();
  if (raw === 'false' || raw === '0' || raw === 'no') return false;
  if (raw === 'true' || raw === '1' || raw === 'yes') return true;
  return process.env.NODE_ENV === 'production';
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT) || 5005,
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  isProduction: process.env.NODE_ENV === 'production',
  rateLimitEnabled: parseRateLimitEnabled(),
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? '',
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  geminiModelFallback:
    process.env.GEMINI_MODEL_FALLBACK?.trim() || 'gemini-2.0-flash-lite',
  aiEnabled: process.env.AI_ENABLED !== 'false',
} as const;
