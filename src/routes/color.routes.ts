import { Router } from "express";
import {
  getColors,
  getDeletedColors,
  getColorById,
  createColor,
  updateColor,
  deleteColor,
  restoreColor,
} from "../controller/color.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/role.middleware";
import {
  validateCreateColor,
  validateUpdateColor,
} from "../middleware/validate/color.validate";

const router = Router();

router.get("/", getColors);
router.get("/deleted", authenticate, requireAdmin, getDeletedColors);
router.get("/:id", getColorById);
router.post("/", authenticate, requireAdmin, validateCreateColor, createColor);
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  validateUpdateColor,
  updateColor,
);
router.delete("/:id", authenticate, requireAdmin, deleteColor);
router.post("/:id/restore", authenticate, requireAdmin, restoreColor);

export default router;
