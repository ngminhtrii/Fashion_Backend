import { Request, Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import {
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam, firstQueryString } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import { productQuestionService } from "../service/product-question.service";

export const listAnsweredQuestions = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const { page, limit, skip } = getPaginationParams(req);
    const result = await productQuestionService.listAnswered(
      productId,
      { skip, limit },
    );
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

export const createProductQuestion = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productQuestionService.create(
      req.user!.id,
      productId,
      req.body.content,
    );
    respondSuccess(res, result);
  },
);

export const listAdminQuestions = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await productQuestionService.listAdmin(
      {
        status: firstQueryString(req.query.status),
        search: firstQueryString(req.query.search),
      },
      { skip, limit },
    );
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

export const answerProductQuestion = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "question id");
    const result = await productQuestionService.answer(
      id,
      req.body.answer,
      req.user!.id,
    );
    respondSuccess(res, result);
  },
);

export const hideProductQuestion = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "question id");
    const result = await productQuestionService.hide(id);
    respondSuccess(res, result);
  },
);

export const unhideProductQuestion = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "question id");
    const result = await productQuestionService.unhide(id);
    respondSuccess(res, result);
  },
);
