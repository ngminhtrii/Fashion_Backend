export const AI_INTENTS = [
  'product_search',
  'outfit_recommendation',
  'product_consultation',
  'support',
  'casual_chat',
  'order_status',
] as const;

export type AiIntent = (typeof AI_INTENTS)[number];

/** Raw JSON shape from Gemini intent extraction. */
export type RawExtractedIntent = {
  intent?: string;
  category?: string | null;
  gender?: string | null;
  style?: string[] | null;
  occasion?: string[] | null;
  color?: string[] | null;
  fit?: string[] | null;
  season?: string[] | null;
  keywords?: string | null;
  orderId?: string | null;
};

/** Validated, normalized intent used by retrieval layer. */
export type ExtractedIntent = {
  intent: AiIntent;
  categorySlug?: string;
  gender?: 'male' | 'female' | 'unisex';
  styles: string[];
  occasions: string[];
  colors: string[];
  fits: string[];
  seasons: string[];
  keywords: string;
  orderId?: string;
};

export const CASUAL_CHAT_INTENT: ExtractedIntent = {
  intent: 'casual_chat',
  styles: [],
  occasions: [],
  colors: [],
  fits: [],
  seasons: [],
  keywords: '',
};
