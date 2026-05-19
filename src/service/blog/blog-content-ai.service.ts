import { z } from 'zod';
import slugify from 'slugify';
import { geminiService } from '../ai/gemini.service';
import { blogRepository } from '../../repository/blog.repository';
import { blogPromptBuilder } from './blog-prompt-builder.service';
import { sanitizePromptInput } from '../../common/utils/sanitize-content.util';
import { pickValidProductIds } from '../../common/utils/ai-parse.util';
import type { BlogAiGeneratedPayload, BlogGenerateInput } from '../../types/blog.types';
import { AppError } from '../../exceptions/app-error';

const aiOutputSchema = z.object({
  title: z.string().min(5).max(200),
  excerpt: z.string().min(20).max(2000),
  slug: z.string().min(3).max(120),
  contentMarkdown: z.string().min(100),
  hashtags: z.array(z.string()).max(15).default([]),
  ctaText: z.string().max(120).default('Khám phá bộ sưu tập'),
  ctaLink: z.string().max(200).default('/products'),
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

const inFlight = new Map<string, Promise<BlogAiGeneratedPayload>>();

function requestKey(input: BlogGenerateInput): string {
  return JSON.stringify({
    topic: input.topic,
    tone: input.tone,
    audience: input.audience,
    contentType: input.contentType,
    length: input.length,
  });
}

export const blogContentAiService = {
  async generate(
    rawInput: BlogGenerateInput,
    adminUserId?: string,
  ): Promise<BlogAiGeneratedPayload> {
    const input: BlogGenerateInput = {
      ...rawInput,
      topic: sanitizePromptInput(rawInput.topic, 300),
      tone: sanitizePromptInput(rawInput.tone, 80),
      audience: sanitizePromptInput(rawInput.audience, 120),
      style: rawInput.style ? sanitizePromptInput(rawInput.style, 80) : undefined,
    };

    if (!input.topic) {
      throw new AppError('Chủ đề bài viết không hợp lệ', 400);
    }

    const key = requestKey(input);
    const existing = inFlight.get(key);
    if (existing) return existing;

    const job = this.runGeneration(input, adminUserId).finally(() => {
      inFlight.delete(key);
    });
    inFlight.set(key, job);
    return job;
  },

  async runGeneration(
    input: BlogGenerateInput,
    adminUserId?: string,
  ): Promise<BlogAiGeneratedPayload> {
    geminiService.assertAvailable();

    const products = await blogRepository.findProductsForAi(30);
    const catalog = products.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category.name,
      brand: p.brand.name,
      gender: p.gender,
      styles: p.styles,
      seasons: p.seasons,
    }));

    const system = blogPromptBuilder.buildSystemInstruction();
    const userPrompt = blogPromptBuilder.buildUserPrompt(input, catalog);

    try {
      const raw = await geminiService.generateJson<unknown>(system, userPrompt);
      const parsed = aiOutputSchema.parse(raw);

      const allowedIds = new Set(products.map((p) => p.id));
      const validIds = pickValidProductIds(parsed.suggestedProductIds, allowedIds, 4);

      const normalizedSlug =
        slugify(parsed.slug, { lower: true, strict: true }) ||
        slugify(parsed.title, { lower: true, strict: true });

      const slugTaken = await blogRepository.slugExists(normalizedSlug);
      const finalSlug = slugTaken
        ? `${normalizedSlug}-${Date.now().toString(36).slice(-4)}`
        : normalizedSlug;

      const result: BlogAiGeneratedPayload = {
        ...parsed,
        slug: finalSlug,
        suggestedProductIds: validIds,
        suggestedProductSlugs: products
          .filter((p) => validIds.includes(p.id))
          .map((p) => p.slug),
      };

      await blogRepository.logGeneration({
        adminUserId: adminUserId ?? null,
        inputJson: input as object,
        outputJson: result as object,
        model: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
        status: 'success',
      });

      return result;
    } catch (err) {
      await blogRepository.logGeneration({
        adminUserId: adminUserId ?? null,
        inputJson: input as object,
        outputJson: undefined,
        status: 'failed',
        errorMessage: err instanceof Error ? err.message : 'Unknown error',
      });
      throw err;
    }
  },
};
