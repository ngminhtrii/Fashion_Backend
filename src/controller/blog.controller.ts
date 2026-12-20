import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import {
  successResponse,
  respondSuccess,
  paginatedResponse,
} from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { blogArticleService } from "../service/blog/blog-article.service";
import {
  BlogContentType,
  type ArticleStatus,
} from "../common/constants/blog.enums";

/**
 * Lấy tin tức thời trang
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getFashionNews = asyncHandler(async (req, res: Response) => {
  const limit = Math.min(Number(req.query.limit) || 3, 12);
  const result = await blogArticleService.getHomeNews(limit);
  respondSuccess(res, result);
});

/**
 * Lấy tin tức công khai
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getPublicArticle = asyncHandler(async (req, res: Response) => {
  const slug = String(req.params.slug);
  const result = await blogArticleService.getPublicBySlug(slug);
  respondSuccess(res, result);
});

/**
 * Lấy từ khóa trending
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getTrendingKeywords = asyncHandler(async (_req, res: Response) => {
  const result = await blogArticleService.listTrendingKeywords();
  respondSuccess(res, result);
});

/**
 * Lấy danh sách bài viết admin
 * @param req - Request
 * @param res - Response
 * @returns void
 */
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

/**
 * Lấy bài viết admin
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getAdminArticle = asyncHandler(async (req, res: Response) => {
  const result = await blogArticleService.getAdminById(String(req.params.id));
  respondSuccess(res, result);
});

/**
 * Tạo bài viết từ AI
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const postGenerateArticle = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const result = await blogArticleService.generateWithAi(
      req.body,
      req.user?.id,
    );
    respondSuccess(res, result);
  },
);

export const postUploadCoverImage = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const result = await blogArticleService.uploadCoverImage(req.file);
    respondSuccess(res, result);
  },
);

/**
 * Tạo bản nháp từ AI
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const postCreateDraftFromAi = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const generated = await blogArticleService.generateWithAi(
      req.body.generation,
      req.user?.id,
    );
    const created = await blogArticleService.createFromAiPayload(
      generated.data,
      {
        ...req.body.generation,
        coverImageUrl: req.body.coverImageUrl,
      },
      req.user?.id,
    );
    respondSuccess(res, created, { statusCode: 201 });
  },
);

/**
 * Tạo bài viết
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const postCreateArticle = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const result = await blogArticleService.createFromInput(
      req.body,
      req.user?.id,
    );
    respondSuccess(res, result, { statusCode: 201 });
  },
);

/**
 * Cập nhật bài viết
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const putUpdateArticle = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const result = await blogArticleService.update(
      String(req.params.id),
      req.body,
    );
    respondSuccess(res, result);
  },
);

/**
 * Tạo lại bài viết
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const postRegenerateArticle = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const result = await blogArticleService.regenerate(
      String(req.params.id),
      req.body,
      req.user?.id,
    );
    respondSuccess(res, result);
  },
);

/**
 * Xóa bài viết
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteArticle = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const result = await blogArticleService.remove(String(req.params.id));
    respondSuccess(res, result);
  },
);

/**
 * Lấy danh sách danh mục bài viết
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getBlogCategories = asyncHandler(async (_req, res: Response) => {
  const result = await blogArticleService.listCategories();
  respondSuccess(res, result);
});

/**
 * Lấy danh sách loại nội dung
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getContentTypes = asyncHandler(async (_req, res: Response) => {
  const types = Object.values(BlogContentType);
  successResponse(res, types, "Content types");
});
