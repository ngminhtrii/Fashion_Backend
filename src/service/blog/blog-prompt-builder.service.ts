import type { BlogContentType } from '../../common/constants/blog.enums';
import type { BlogGenerateInput } from '../../types/blog.types';

const CONTENT_TYPE_LABELS: Record<BlogContentType, string> = {
  fashion_blog: 'bài viết thời trang',
  trend_article: 'bài viết về xu hướng',
  product_marketing: 'bài viết giới thiệu sản phẩm',
  outfit_inspiration: 'bài viết gợi ý trang phục',
  styling_guide: 'bài viết hướng dẫn phối đồ',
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
    return `Bạn là biên tập viên thời trang cao cấp cho một cửa hàng bán lẻ trực tuyến tại Việt Nam.
Viết hoàn toàn bằng tiếng Việt tự nhiên, tinh tế, không lặp từ khóa và không dùng tiếng Anh nếu có cách diễn đạt tiếng Việt tương đương.
Mỗi bài có tiêu đề mục rõ ràng bằng markdown, đoạn văn ngắn, lời mời mua hàng tự nhiên và mục sản phẩm gợi ý.
Trả lời CHỈ bằng JSON hợp lệ theo schema đã cho — không markdown fence, không giải thích thêm.`;
  },

  buildUserPrompt(
    input: BlogGenerateInput,
    catalog: CatalogLine[],
  ): string {
    const typeLabel =
      CONTENT_TYPE_LABELS[input.contentType as BlogContentType] ??
      input.contentType;
    const length = LENGTH_WORDS[input.length ?? 'medium'];
    const catalogJson = JSON.stringify(catalog.slice(0, 25));

    return `Tạo ${typeLabel} cho cửa hàng thời trang Việt Nam.

INPUT:
- Chủ đề: ${input.topic}
- Giọng văn: ${input.tone}
- Đối tượng: ${input.audience}
- Ngôn ngữ: tiếng Việt
- Mùa: ${input.season ?? 'không giới hạn'}
- Đối tượng giới tính: ${input.gender === 'unisex' ? 'mọi giới tính' : input.gender ?? 'mọi giới tính'}
- Phong cách: ${input.style ?? 'hiện đại'}
- Độ dài: ${length}
${input.productIds?.length ? `- Sản phẩm người biên tập đã chọn (chỉ dùng các sản phẩm này): ${input.productIds.join(', ')}` : ''}

Danh sách sản phẩm (chỉ sử dụng mã sản phẩm/đường dẫn có trong danh sách):
${catalogJson}

YÊU CẦU NỘI DUNG:
- Toàn bộ nội dung hiển thị cho người đọc phải viết bằng tiếng Việt tự nhiên; không dùng tiếng Anh nếu có cách diễn đạt tiếng Việt tương đương.
- title: hấp dẫn, không giật tít quá mức
- excerpt: 2–3 câu giới thiệu thu hút
- slug: chữ thường không dấu, các từ nối bằng dấu gạch ngang
- contentMarkdown: bài đầy đủ markdown với các mục Mở đầu, Xu hướng/ý chính, Cách phối, Sản phẩm gợi ý (nếu có), Câu hỏi thường gặp
- hashtags: 5–8 từ khóa tiếng Việt, không kèm dấu #
- ctaText, ctaLink (ví dụ /products); lời kêu gọi phải viết bằng tiếng Việt
- readTimeMinutes: thời gian đọc ước lượng
- suggestedProductIds: tối đa 4 mã sản phẩm từ danh sách
- suggestedProductSlugs: mã đường dẫn tương ứng với sản phẩm đã chọn
- imageSuggestions: 2–3 mô tả hình minh họa bằng tiếng Việt
- faqs: 2–4 cặp câu hỏi và trả lời bằng tiếng Việt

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
  "suggestedProductIds": string[],
  "suggestedProductSlugs": string[],
  "imageSuggestions": string[],
  "faqs": [{ "question": string, "answer": string }]
}`;
  },
};
