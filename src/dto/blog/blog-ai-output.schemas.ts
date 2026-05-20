import { z } from "zod";

/**
 * Schema phản hồi JSON từ Gemini khi sinh nội dung blog
 */
export const blogAiOutputSchema = z.object({
  title: z.string().min(5).max(200),
  excerpt: z.string().min(20).max(2000),
  slug: z.string().min(3).max(120),
  contentMarkdown: z.string().min(100),
  hashtags: z.array(z.string()).max(15).default([]),
  ctaText: z.string().max(120).default("Khám phá bộ sưu tập"),
  ctaLink: z.string().max(200).default("/products"),
  readTimeMinutes: z.number().int().min(1).max(60).default(5),
  seo: z.object({
    metaTitle: z.string().max(120),
    metaDescription: z.string().max(320),
    keywords: z.array(z.string()).max(20).default([]),
    seoScore: z.number().int().min(0).max(100).default(70),
    internalLinks: z.array(z.string()).max(15).default([]),
    ogImageSuggestion: z.string().optional(),
  }),
  suggestedProductIds: z.array(z.string()).max(8).default([]),
  suggestedProductSlugs: z.array(z.string()).max(8).default([]),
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
