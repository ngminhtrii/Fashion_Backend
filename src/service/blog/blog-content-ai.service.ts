import slugify from "slugify";
import { blogAiOutputSchema } from "../../dto/blog/blog-ai-output.schemas";
import { geminiService } from "../ai/gemini.service";
import { blogRepository } from "../../repository/blog.repository";
import { blogPromptBuilder } from "./blog-prompt-builder.service";
import { sanitizePromptInput } from "../../common/utils/sanitize-content.util";
import { pickValidProductIds } from "../../common/utils/ai-parse.util";
import type {
  BlogAiGeneratedPayload,
  BlogGenerateInput,
} from "../../types/blog.types";
import { AppError } from "../../exceptions/app-error";

const inFlight = new Map<string, Promise<BlogAiGeneratedPayload>>();

function requestKey(input: BlogGenerateInput): string {
  return JSON.stringify(input);
}

export const blogContentAiService = {
  async generate(
    rawInput: BlogGenerateInput,
    adminUserId?: string,
  ): Promise<BlogAiGeneratedPayload> {
    if (
      rawInput.productIds !== undefined &&
      !Array.isArray(rawInput.productIds)
    ) {
      throw new AppError("Danh sách sản phẩm không hợp lệ", 400);
    }
    const requestedProductIds = (rawInput.productIds ?? []).map((id) =>
      typeof id === "string" ? id.trim() : "",
    );
    if (requestedProductIds.some((id) => !id)) {
      throw new AppError("Danh sách sản phẩm không hợp lệ", 400);
    }
    const productIds = [...new Set(requestedProductIds)];
    if (productIds.length > 4) {
      throw new AppError("Bạn chỉ có thể chọn tối đa 4 sản phẩm", 400);
    }

    const input: BlogGenerateInput = {
      ...rawInput,
      topic: sanitizePromptInput(rawInput.topic, 300),
      tone: sanitizePromptInput(rawInput.tone, 80),
      audience: sanitizePromptInput(rawInput.audience, 120),
      contentType: sanitizePromptInput(rawInput.contentType, 80),
      style: rawInput.style
        ? sanitizePromptInput(rawInput.style, 80)
        : undefined,
      productIds,
    };

    if (!input.topic) {
      throw new AppError("Chủ đề bài viết không hợp lệ", 400);
    }
    if (!input.contentType) {
      throw new AppError("Loại bài viết không hợp lệ", 400);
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

    const products = await blogRepository.findProductsForAi(
      input.productIds?.length ? 4 : 30,
      input.productIds,
    );
    if (input.productIds?.length && products.length !== input.productIds.length) {
      throw new AppError("Một hoặc nhiều sản phẩm đã chọn không còn khả dụng", 400);
    }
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
      const raw = await geminiService.generateJson<unknown>(system, userPrompt, {
        maxOutputTokens: 8192,
        temperature: 0.6,
        responseMimeType: "application/json",
        thinkingBudget: 0,
      });
      const parsed = blogAiOutputSchema.parse(raw);

      const allowedIds = new Set(products.map((p) => p.id));
      const validIds = input.productIds?.length
        ? input.productIds.filter((id) => allowedIds.has(id))
        : pickValidProductIds(parsed.suggestedProductIds, allowedIds, 4);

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
        inputJson: input as unknown as Record<string, unknown>,
        outputJson: result as unknown as Record<string, unknown>,
        model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
        status: "success",
      });

      return result;
    } catch (err) {
      await blogRepository.logGeneration({
        adminUserId: adminUserId ?? null,
        inputJson: input as unknown as Record<string, unknown>,
        outputJson: undefined,
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "Unknown error",
      });
      throw err;
    }
  },
};
