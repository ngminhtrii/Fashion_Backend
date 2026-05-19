import { Response } from 'express';
import { asyncHandler } from '../common/utils/async-handler';
import { successResponse, paginatedResponse } from '../common/utils/response';
import { AuthRequest } from '../middleware/auth.middleware';
import { blogArticleService } from '../service/blog/blog-article.service';
import {
  BlogContentType,
  type ArticleStatus,
} from '../common/constants/blog.enums';

export const getFashionNews = asyncHandler(async (req, res: Response) => {
  const limit = Math.min(Number(req.query.limit) || 3, 12);
  const result = await blogArticleService.getHomeNews(limit);
  successResponse(res, result.data, result.message);
});

export const getPublicArticle = asyncHandler(async (req, res: Response) => {
  const slug = String(req.params.slug);
  const result = await blogArticleService.getPublicBySlug(slug);
  successResponse(res, result.data, result.message);
});

export const getTrendingKeywords = asyncHandler(async (_req, res: Response) => {
  const result = await blogArticleService.listTrendingKeywords();
  successResponse(res, result.data, result.message);
});

export const listAdminArticles = asyncHandler(async (req, res: Response) => {
  const result = await blogArticleService.listAdmin({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
    status: req.query.status as ArticleStatus | undefined,
    search: req.query.search as string | undefined,
    categoryId: req.query.categoryId as string | undefined,
  });
  paginatedResponse(res, result.data, result.pagination!, result.message);
});

export const getAdminArticle = asyncHandler(async (req, res: Response) => {
  const result = await blogArticleService.getAdminById(String(req.params.id));
  successResponse(res, result.data, result.message);
});

export const postGenerateArticle = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const result = await blogArticleService.generateWithAi(req.body, req.user?.id);
    successResponse(res, result.data, result.message);
  },
);

export const postCreateDraftFromAi = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const generated = await blogArticleService.generateWithAi(
      req.body.generation,
      req.user?.id,
    );
    const created = await blogArticleService.createFromAiPayload(
      generated.data,
      req.body.generation,
      req.user?.id,
    );
    successResponse(res, created.data, created.message, 201);
  },
);

export const postCreateArticle = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const result = await blogArticleService.createFromInput(req.body, req.user?.id);
    successResponse(res, result.data, result.message, 201);
  },
);

export const putUpdateArticle = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await blogArticleService.update(String(req.params.id), req.body);
  successResponse(res, result.data, result.message);
});

export const postRegenerateArticle = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const result = await blogArticleService.regenerate(
      String(req.params.id),
      req.body,
      req.user?.id,
    );
    successResponse(res, result.data, result.message);
  },
);

export const deleteArticle = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await blogArticleService.remove(String(req.params.id));
  successResponse(res, result.data, result.message);
});

export const getBlogCategories = asyncHandler(async (_req, res: Response) => {
  const result = await blogArticleService.listCategories();
  successResponse(res, result.data, result.message);
});

export const getContentTypes = asyncHandler(async (_req, res: Response) => {
  const types = Object.values(BlogContentType);
  successResponse(res, types, 'Content types');
});
