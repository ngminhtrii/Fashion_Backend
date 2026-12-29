import { parseBodyMeasures } from "./body-measure-parser.util";

export type FitVerdict =
  | "fit"
  | "slightly_tight"
  | "tight"
  | "slightly_loose"
  | "loose"
  | "unknown";

export type ConsultationSizeRow = {
  sizeId: string;
  label: string;
  description: string | null;
  stock: number;
};

export type FitAssessment = {
  heightCm?: number;
  weightKg?: number;
  askedSizeLabel?: string;
  recommendedSizeLabel?: string;
  verdict: FitVerdict;
  confidence: "high" | "medium" | "low";
  headline: string;
  detail: string;
  followUpSuggestions: string[];
};

const LETTER_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL"];

const letterIndex = (label: string): number => {
  const u = label.toUpperCase();
  const i = LETTER_ORDER.indexOf(u);
  return i >= 0 ? i : -1;
};

const normalizeSizeLabel = (
  value: string | number,
  description: string | null,
): string => {
  const raw = String(value).trim();
  if (/^(XXS|XS|S|M|L|XL|XXL|2XL|3XL)$/i.test(raw)) return raw.toUpperCase();
  if (description) {
    const m = description.match(/\b(XXS|XS|S|M|L|XL|XXL|2XL|3XL)\b/i);
    if (m) return m[1].toUpperCase();
  }
  const num = Number(raw);
  if (Number.isInteger(num) && num >= 0 && num <= 10) {
    const map = ["", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL"];
    if (map[num]) return map[num];
  }
  return raw;
};

const parseHeightRangeFromDescription = (
  description: string,
): { min?: number; max?: number } => {
  const m = description.match(
    /(\d{2,3})\s*[-–~]\s*(\d{2,3})\s*(?:cm)?/i,
  );
  if (!m) return {};
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (a >= 130 && b >= 130) return { min: Math.min(a, b), max: Math.max(a, b) };
  return {};
};

/** Heuristic top-size recommendation for adult VN sizing (when DB has no ranges). */
const recommendLetterSize = (
  heightCm: number,
  weightKg: number,
  productFits: string[],
): string => {
  let idx = 2; // M
  if (heightCm < 158) idx = 1;
  else if (heightCm < 165) idx = 2;
  else if (heightCm < 172) idx = 2;
  else if (heightCm < 178) idx = 3;
  else idx = 4;

  const bmi = weightKg / (heightCm / 100) ** 2;
  if (bmi < 18.5) idx -= 1;
  else if (bmi > 25) idx += 1;
  else if (weightKg > heightCm - 105) idx += 1;

  const fits = productFits.map((f) => f.toLowerCase());
  if (fits.some((f) => f.includes("oversize") || f.includes("relaxed"))) {
    idx += 1;
  }
  if (fits.some((f) => f.includes("slim") || f.includes("fitted"))) {
    idx -= 1;
  }

  idx = Math.max(0, Math.min(LETTER_ORDER.length - 1, idx));
  return LETTER_ORDER[idx];
};

const verdictFromDelta = (delta: number): FitVerdict => {
  if (delta === 0) return "fit";
  if (delta === 1) return "slightly_loose";
  if (delta >= 2) return "loose";
  if (delta === -1) return "slightly_tight";
  return "tight";
};

const verdictToHeadlineVi = (
  verdict: FitVerdict,
  asked: string,
  productName: string,
): string => {
  switch (verdict) {
    case "fit":
      return `Với số đo bạn cung cấp, size ${asked} của «${productName}» nên vừa (ước lượng shop).`;
    case "slightly_loose":
      return `Size ${asked} có thể hơi rộng một chút so với số đo của bạn — vẫn mặc được nếu bạn thích thoải mái.`;
    case "loose":
      return `Size ${asked} có thể rộng so với số đo của bạn; shop gợi ý cân nhắc size nhỏ hơn.`;
    case "slightly_tight":
      return `Size ${asked} có thể hơi chật — nếu form ôm thì được, không thì nên lên size.`;
    case "tight":
      return `Size ${asked} dễ chật với số đo hiện tại; shop khuyên chọn size lớn hơn.`;
    default:
      return `Shop cần thêm số đo để chốt size ${asked} cho «${productName}».`;
  }
};

export const buildFitAssessment = (options: {
  message: string;
  productName: string;
  productFits: string[];
  sizes: ConsultationSizeRow[];
  selectedSizeLabel?: string;
}): FitAssessment | null => {
  const measures = parseBodyMeasures(options.message);
  const asked =
    measures.mentionedSizeLabel ??
    options.selectedSizeLabel ??
    undefined;

  const heightCm = measures.heightCm;
  const weightKg = measures.weightKg;

  if (!asked && (!heightCm || !weightKg)) return null;
  if (!heightCm || !weightKg) {
    if (asked && options.sizes.length) {
      return {
        askedSizeLabel: asked,
        heightCm,
        weightKg,
        verdict: "unknown",
        confidence: "low",
        headline: `Bạn đang hỏi size ${asked} — gửi thêm chiều cao (cm) và cân nặng (kg) để shop chốt vừa hay không nhé.`,
        detail: "",
        followUpSuggestions: [
          "Tôi cao 170cm nặng 60kg",
          "So sánh size M và L",
        ],
      };
    }
    return null;
  }

  const catalog = options.sizes.map((s) => ({
    ...s,
    label: normalizeSizeLabel(s.label, s.description),
  }));

  let recommended = recommendLetterSize(
    heightCm,
    weightKg,
    options.productFits,
  );

  const askedRow = asked
    ? catalog.find(
        (s) =>
          s.label.toUpperCase() === asked.toUpperCase() ||
          s.sizeId === asked,
      )
    : undefined;

  if (askedRow?.description) {
    const range = parseHeightRangeFromDescription(askedRow.description);
    if (range.min != null && range.max != null) {
      let verdict: FitVerdict = "fit";
      if (heightCm < range.min) verdict = "tight";
      else if (heightCm > range.max) verdict = "loose";
      else verdict = "fit";

      return {
        heightCm,
        weightKg,
        askedSizeLabel: askedRow.label,
        recommendedSizeLabel: recommended,
        verdict,
        confidence: "high",
        headline: verdictToHeadlineVi(
          verdict,
          askedRow.label,
          options.productName,
        ),
        detail: `Bảng size ghi size ${askedRow.label}: ${askedRow.description}. Số đo bạn: ${heightCm}cm, ${weightKg}kg.`,
        followUpSuggestions: buildFollowUps(catalog, askedRow.label, verdict),
      };
    }
  }

  if (!asked) {
    const inStock = catalog.find(
      (s) => s.label.toUpperCase() === recommended && s.stock > 0,
    );
    const pick = inStock?.label ?? recommended;
    return {
      heightCm,
      weightKg,
      recommendedSizeLabel: pick,
      verdict: "fit",
      confidence: "medium",
      headline: `Với ${heightCm}cm / ${weightKg}kg, shop gợi ý size ${pick} cho «${options.productName}».`,
      detail: `Ước lượng theo form sản phẩm (${options.productFits.join(", ") || "chuẩn"}).`,
      followUpSuggestions: [
        `Size ${pick} còn hàng không?`,
        "Tôi thích mặc rộng hơn thì chọn size nào?",
      ],
    };
  }

  const askedIdx = letterIndex(asked);
  const recIdx = letterIndex(recommended);
  let verdict: FitVerdict = "unknown";
  let confidence: FitAssessment["confidence"] = "medium";

  if (askedIdx >= 0 && recIdx >= 0) {
    verdict = verdictFromDelta(askedIdx - recIdx);
  } else {
    verdict = "unknown";
    confidence = "low";
  }

  return {
    heightCm,
    weightKg,
    askedSizeLabel: asked,
    recommendedSizeLabel: recommended,
    verdict,
    confidence,
    headline:
      verdict === "unknown"
        ? `Với ${heightCm}cm / ${weightKg}kg, shop ước lượng size ${recommended} là hợp lý; size ${asked} bạn hỏi cần đối chiếu thêm với form áo.`
        : verdictToHeadlineVi(verdict, asked, options.productName),
    detail: `Gợi ý nội bộ: size ${recommended} (BMI ${(weightKg / (heightCm / 100) ** 2).toFixed(1)}).`,
    followUpSuggestions: buildFollowUps(catalog, asked, verdict),
  };
};

function buildFollowUps(
  catalog: ConsultationSizeRow[],
  askedLabel: string,
  verdict: FitVerdict,
): string[] {
  const labels = catalog.map((s) =>
    normalizeSizeLabel(s.label, s.description),
  );
  const idx = letterIndex(askedLabel);
  const out: string[] = [];
  if (verdict === "tight" || verdict === "slightly_tight") {
    const up = idx >= 0 ? LETTER_ORDER[idx + 1] : undefined;
    if (up && labels.includes(up)) out.push(`Thử size ${up} thay ${askedLabel}?`);
  }
  if (verdict === "loose" || verdict === "slightly_loose") {
    const down = idx > 0 ? LETTER_ORDER[idx - 1] : undefined;
    if (down && labels.includes(down))
      out.push(`Thử size ${down} thay ${askedLabel}?`);
  }
  out.push("Form áo này ôm hay rộng?");
  return out.slice(0, 3);
}