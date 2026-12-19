import { GoogleGenerativeAI, type GenerationConfig } from '@google/generative-ai';
import { env } from './env';

export type GeminiCallOptions = {
  maxOutputTokens?: number;
  temperature?: number;
  responseMimeType?: GenerationConfig['responseMimeType'];
  /** 0 turns off Gemini 2.5 thinking so the token budget is used for the answer. */
  thinkingBudget?: number;
};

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

export const getGeminiModel = (
  systemInstruction?: string,
  modelName?: string,
  options?: GeminiCallOptions,
) => {
  const genAI = getGeminiClient();
  const model = modelName ?? env.geminiModel;
  const generationConfig: GenerationConfig & {
    thinkingConfig?: { thinkingBudget: number };
  } = {
    temperature: options?.temperature ?? 0.4,
    maxOutputTokens: options?.maxOutputTokens ?? 1024,
  };
  if (options?.responseMimeType) {
    generationConfig.responseMimeType = options.responseMimeType;
  }
  if (options?.thinkingBudget != null && model.includes('2.5')) {
    generationConfig.thinkingConfig = { thinkingBudget: options.thinkingBudget };
  }
  return genAI.getGenerativeModel({
    model,
    systemInstruction,
    generationConfig,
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
