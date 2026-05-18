export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT) || 5005,
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  isProduction: process.env.NODE_ENV === 'production',
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? '',
  /** Use versioned ids supported by generativelanguage.googleapis.com v1beta. */
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  geminiModelFallback:
    process.env.GEMINI_MODEL_FALLBACK?.trim() || 'gemini-2.0-flash-lite',
  aiEnabled: process.env.AI_ENABLED !== 'false',
} as const;
