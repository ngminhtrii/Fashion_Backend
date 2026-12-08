import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import {
  answerProductQuestion,
  hideProductQuestion,
  listAdminQuestions,
} from "../controller/product-question.controller";
import { answerProductQuestionSchema } from "../dto/product-question/product-question.schemas";

const router = Router();

router.use(authenticate, requireAdmin);
router.get("/", listAdminQuestions);
router.patch("/:id/answer", validateBody(answerProductQuestionSchema), answerProductQuestion);
router.patch("/:id/hide", hideProductQuestion);

export default router;
