import { z } from "zod";

const asString = z.union([z.string(), z.number()]).transform((value) => String(value));

/**
 * Schema phản hồi JSON từ Gemini khi sinh nội dung blog
 */
export const blogAiOutputSchema = z.object({
  title: z.string().min(5).max(200),
  excerpt: z.string().min(20).max(2000),
  slug: z.string().min(3).max(120),
  contentMarkdown: z.string().min(100),
  hashtags: z.array(asString).max(15).default([]),
  ctaText: z.string().max(120).default("Khám phá bộ sưu tập"),
  ctaLink: z.string().max(200).default("/products"),
  readTimeMinutes: z.coerce.number().int().min(1).max(60).catch(5),
  suggestedProductIds: z.array(asString).max(8).default([]),
  suggestedProductSlugs: z.array(asString).max(8).default([]),
  imageSuggestions: z.array(z.string()).max(6).default([]),
  faqs: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      }),
    )
    .max(6)
    .default([]),
});

export type BlogAiOutput = z.infer<typeof blogAiOutputSchema>;
