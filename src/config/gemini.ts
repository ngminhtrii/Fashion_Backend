import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from './env';

let client: GoogleGenerativeAI | null = null;

export const isGeminiConfigured = (): boolean =>
  env.aiEnabled && env.geminiApiKey.length > 0;

export const getGeminiClient = (): GoogleGenerativeAI => {
  if (!isGeminiConfigured()) {
    throw new Error('Gemini API is not configured. Set GEMINI_API_KEY and AI_ENABLED=true.');
  }
  if (!client) {
    client = new GoogleGenerativeAI(env.geminiApiKey);
  }
  return client;
};

export const getGeminiModel = (systemInstruction?: string, modelName?: string) => {
  const genAI = getGeminiClient();
  return genAI.getGenerativeModel({
    model: modelName ?? env.geminiModel,
    systemInstruction,
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 1024,
    },
  });
};

/** Known-good model ids for AI Studio API (see ai.google.dev/gemini-api/docs/models). */
const BUILTIN_MODEL_CANDIDATES = [
  'gemini-2.5-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash',
  'gemini-2.5-flash-lite',
] as const;

export const getGeminiModelCandidates = (): string[] => {
  const fromEnv = [env.geminiModel, env.geminiModelFallback].filter(Boolean);
  return [...new Set([...fromEnv, ...BUILTIN_MODEL_CANDIDATES])];
};
