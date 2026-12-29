import {
  AiIntent,
  CASUAL_CHAT_INTENT,
  ExtractedIntent,
  RawExtractedIntent,
  AI_INTENTS,
} from "../../types/ai/intent.types";

const CATEGORY_ALIASES: Record<string, string[]> = {
  shirt: ["shirt", "tshirt", "tee", "ao", "áo", "thun", "somi", "sơ mi"],
  pants: ["pants", "trousers", "jeans", "quan", "quần", "kaki"],
  dress: ["dress", "vay", "váy", "dam", "đầm"],
  shoes: ["shoes", "sneaker", "giay", "giày", "boot"],
  bag: ["bag", "tui", "túi", "backpack"],
  jacket: ["jacket", "ao khoac", "áo khoác", "hoodie"],
  accessory: ["accessory", "phu kien", "phụ kiện", "belt", "hat", "mũ"],
};

const GENDER_VALUES = new Set(["male", "female", "unisex"]);

const normalizeToken = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ");

const normalizeList = (values?: string[] | null): string[] => {
  if (!values?.length) return [];
  return [...new Set(values.map(normalizeToken).filter((v) => v.length >= 2))];
};

export const resolveCategorySlug = (
  raw?: string | null,
): string | undefined => {
  if (!raw?.trim()) return undefined;
  const token = normalizeToken(raw);
  for (const [slug, aliases] of Object.entries(CATEGORY_ALIASES)) {
    if (
      aliases.some(
        (a) => token.includes(normalizeToken(a)) || normalizeToken(a) === token,
      )
    ) {
      return slug;
    }
  }
  return token.replace(/\s+/g, "-");
};

const parseIntent = (raw?: string): AiIntent => {
  const token = normalizeToken(raw ?? "");
  if ((AI_INTENTS as readonly string[]).includes(token)) {
    return token as AiIntent;
  }
  if (/order|don|đơn/.test(token)) return "order_status";
  if (/faq|support|policy|chinh sach|chính sách/.test(token)) return "support";
  if (/outfit|phoi|phối|combo|set/.test(token)) return "outfit_recommendation";
  if (/consult|tu van|tư vấn|size|fit|product_consultation/.test(token))
    return "product_consultation";
  if (/search|product|san pham|sản phẩm/.test(token)) return "product_search";
  return "casual_chat";
};

const parseGender = (raw?: string | null): ExtractedIntent["gender"] => {
  const token = normalizeToken(raw ?? "");
  if (GENDER_VALUES.has(token)) return token as ExtractedIntent["gender"];
  if (/nam|male|men/.test(token)) return "male";
  if (/nu|nữ|female|women/.test(token)) return "female";
  if (/unisex|ca hai|chung/.test(token)) return "unisex";
  return undefined;
};

export const normalizeExtractedIntent = (
  raw: RawExtractedIntent,
  fallbackMessage: string,
): ExtractedIntent => {
  const intent = parseIntent(raw.intent);
  const keywords = (raw.keywords?.trim() || fallbackMessage.trim()).slice(
    0,
    300,
  );

  return {
    intent,
    categorySlug: resolveCategorySlug(raw.category),
    gender: parseGender(raw.gender),
    styles: normalizeList(raw.style),
    occasions: normalizeList(raw.occasion),
    colors: normalizeList(raw.color),
    fits: normalizeList(raw.fit),
    seasons: normalizeList(raw.season),
    keywords,
    orderId: raw.orderId?.trim() || undefined,
  };
};

export const fallbackIntentFromMessage = (message: string): ExtractedIntent => {
  const lower = message.toLowerCase();
  if (/đơn|order|mã đơn/.test(lower)) {
    return { ...CASUAL_CHAT_INTENT, intent: "order_status", keywords: message };
  }
  if (
    /cao|nặng|kg|cm|vừa|chật|rộng|cỡ|mặc.*size|size.*vừa|1m\d|đang chọn|sản phẩm này|món này/.test(
      lower,
    )
  ) {
    return {
      ...CASUAL_CHAT_INTENT,
      intent: "product_consultation",
      keywords: message.trim(),
    };
  }
  if (/giao|ship|đổi|trả|thanh toán|vnpay|cod|chính sách/.test(lower)) {
    return { ...CASUAL_CHAT_INTENT, intent: "support", keywords: message };
  }
  if (/tìm|áo|quần|giày|váy|túi|mũ|outfit|phối/.test(lower)) {
    return {
      ...CASUAL_CHAT_INTENT,
      intent: /phối|outfit/.test(lower)
        ? "outfit_recommendation"
        : "product_search",
      keywords: message.trim(),
    };
  }
  return { ...CASUAL_CHAT_INTENT, keywords: message.trim() };
};
