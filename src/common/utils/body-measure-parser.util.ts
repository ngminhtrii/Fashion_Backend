const normalizeMsg = (message: string): string =>
  message
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/,/g, ".");

/** Parse height in cm from Vietnamese chat (1m7, 1.70m, 170cm, cao 175...). */
export const parseHeightCm = (message: string): number | undefined => {
  const text = normalizeMsg(message);

  const vnMeter = text.match(/\b1\s*m\s*(\d{1,2})\b/);
  if (vnMeter) {
    const part = vnMeter[1];
    if (part.length === 1) return 160 + Number(part) * 10;
    const n = Number(part);
    if (n >= 50 && n <= 99) return n;
    return 100 + n;
  }

  const decimalM = text.match(/\b1\s*[.,]\s*(\d{2})\s*(?:m|met)?\b/);
  if (decimalM) return 100 + Number(decimalM[1]);

  const mShort = text.match(/\b(\d)\s*m\s*(\d{1,2})\b/);
  if (mShort) {
    const meters = Number(mShort[1]);
    const tail = mShort[2];
    if (tail.length === 1) return meters * 100 + Number(tail) * 10;
    return meters * 100 + Number(tail);
  }

  const cmExplicit = text.match(/(\d{2,3})\s*(?:cm|centimet)/);
  if (cmExplicit) {
    const n = Number(cmExplicit[1]);
    if (n >= 130 && n <= 220) return n;
  }

  const cao = text.match(/cao\s*(\d{2,3})/);
  if (cao) {
    const n = Number(cao[1]);
    if (n >= 130 && n <= 220) return n;
    if (n >= 4 && n <= 9) return 100 + n * 10;
  }

  return undefined;
};

export const parseWeightKg = (message: string): number | undefined => {
  const text = normalizeMsg(message);
  const kg = text.match(/(?:nang|can nang|kg)?\s*(\d{2,3})\s*(?:kg|kilogram)?/);
  if (kg) {
    const n = Number(kg[1]);
    if (n >= 35 && n <= 200) return n;
  }
  const nang = text.match(/nang\s*(\d{2,3})/);
  if (nang) {
    const n = Number(nang[1]);
    if (n >= 35 && n <= 200) return n;
  }
  return undefined;
};

const SIZE_LABELS = [
  "3xl",
  "2xl",
  "xxl",
  "xl",
  "l",
  "m",
  "s",
  "xs",
  "xxs",
] as const;

/** User-mentioned size label (size L, cỡ M, size 32...). */
export const parseMentionedSizeLabel = (message: string): string | undefined => {
  const text = normalizeMsg(message);

  const chosen = text.match(
    /(?:chon|size|co|kich co)\s*(xxs|xs|s|m|l|xl|xxl|2xl|3xl|\d{2})\b/i,
  );
  if (chosen) return chosen[1].toUpperCase();

  for (const label of SIZE_LABELS) {
    const re = new RegExp(
      `\\b${label}\\b(?=\\s*(?:co vua|vua|duoc|ok|on|khong|không))`,
      "i",
    );
    if (re.test(text)) return label.toUpperCase();
  }

  const numeric = text.match(/(?:size|co)\s*(\d{2})(?:\s|$|[,.])/);
  if (numeric) return numeric[1];

  return undefined;
};

export const parseBodyMeasures = (message: string) => ({
  heightCm: parseHeightCm(message),
  weightKg: parseWeightKg(message),
  mentionedSizeLabel: parseMentionedSizeLabel(message),
});