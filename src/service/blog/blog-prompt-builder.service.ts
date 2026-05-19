import type { BlogContentType } from '../../common/constants/blog.enums';
import type { BlogGenerateInput } from '../../types/blog.types';

const CONTENT_TYPE_LABELS: Record<BlogContentType, string> = {
  seo_article: 'bài SEO chuyên sâu',
  fashion_blog: 'bài blog thời trang editorial',
  trend_article: 'bài xu hướng (trend)',
  product_marketing: 'bài marketing sản phẩm',
  outfit_inspiration: 'cảm hứng phối đồ (outfit inspiration)',
  styling_guide: 'hướng dẫn phối đồ (styling guide)',
};

const LENGTH_WORDS: Record<NonNullable<BlogGenerateInput['length']>, string> = {
  short: '600–900 từ',
  medium: '1000–1400 từ',
  long: '1600–2200 từ',
};

export type CatalogLine = {
  id: string;
  slug: string;
  name: string;
  category: string;
  brand: string;
  gender?: string | null;
  styles: string[];
  seasons: string[];
};

export const blogPromptBuilder = {
  buildSystemInstruction(): string {
    return `Bạn là biên tập viên thời trang cao cấp cho một cửa hàng ecommerce Việt Nam.
Viết tiếng Việt tự nhiên, giọng editorial tinh tế — không văn AI generic, không spam từ khóa.
Mỗi bài có cấu trúc heading rõ (markdown ##, ###), đoạn ngắn, CTA mềm, section "Shop The Look".
Trả lời CHỈ bằng JSON hợp lệ theo schema đã cho — không markdown fence, không giải thích thêm.`;
  },

  buildUserPrompt(
    input: BlogGenerateInput,
    catalog: CatalogLine[],
  ): string {
    const typeLabel = CONTENT_TYPE_LABELS[input.contentType];
    const length = LENGTH_WORDS[input.length ?? 'medium'];
    const catalogJson = JSON.stringify(catalog.slice(0, 25));

    return `Tạo ${typeLabel} cho shop thời trang.

INPUT:
- Chủ đề: ${input.topic}
- Tone: ${input.tone}
- Đối tượng: ${input.audience}
- Ngôn ngữ: ${input.language ?? 'vi'}
- Mùa: ${input.season ?? 'không rõ'}
- Giới tính: ${input.gender ?? 'unisex'}
- Phong cách: ${input.style ?? 'contemporary'}
- Độ dài: ${length}

CATALOG (chỉ gợi ý product id/slug có trong danh sách):
${catalogJson}

YÊU CẦU NỘI DUNG:
- title: hấp dẫn, không clickbait thô
- excerpt: 2–3 câu hook
- slug: latin, lowercase, dấu gạch ngang, không dấu tiếng Việt
- contentMarkdown: bài đầy đủ markdown với ## intro, ## xu hướng/ý chính, ## cách phối, ## Shop The Look (bullet sản phẩm), ## FAQ ngắn
- hashtags: 5–8 tag không dấu #
- ctaText, ctaLink (vd /products)
- readTimeMinutes: ước lượng
- seo: metaTitle ≤60 ký tự, metaDescription 140–160 ký tự, keywords 6–10, seoScore 0–100, internalLinks paths (/products, /product/slug...)
- suggestedProductIds: tối đa 4 id từ catalog
- suggestedProductSlugs: khớp ids
- imageSuggestions: 2–3 mô tả ảnh minh họa
- faqs: 2–4 cặp Q&A

JSON schema:
{
  "title": string,
  "excerpt": string,
  "slug": string,
  "contentMarkdown": string,
  "hashtags": string[],
  "ctaText": string,
  "ctaLink": string,
  "readTimeMinutes": number,
  "seo": {
    "metaTitle": string,
    "metaDescription": string,
    "keywords": string[],
    "seoScore": number,
    "internalLinks": string[],
    "ogImageSuggestion": string
  },
  "suggestedProductIds": string[],
  "suggestedProductSlugs": string[],
  "imageSuggestions": string[],
  "faqs": [{ "question": string, "answer": string }]
}`;
  },
};
