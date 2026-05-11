import { Router } from "express";
import {
  getVariants,
  getDeletedVariants,
  getVariantById,
  getVariantsByProduct,
  createVariant,
  updateVariant,
  deleteVariant,
  restoreVariant,
  toggleVariantStatus,
  uploadVariantImages,
  deleteVariantImage,
  setVariantMainImage,
  reorderVariantImages,
} from "../controller/variant.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/role.middleware";
import { uploadVariantImages as multerUploadVariantImages } from "../config/cloudinary";

const router = Router();

router.get("/", authenticate, requireAdmin, getVariants);
router.get("/deleted", authenticate, requireAdmin, getDeletedVariants);
router.get("/product/:productId", getVariantsByProduct);
router.get("/:id", getVariantById);
router.post("/", authenticate, requireAdmin, createVariant);
router.put("/:id", authenticate, requireAdmin, updateVariant);
router.delete("/:id", authenticate, requireAdmin, deleteVariant);
router.post("/:id/restore", authenticate, requireAdmin, restoreVariant);
router.patch("/:id/status", authenticate, requireAdmin, toggleVariantStatus);
router.post(
  "/:id/images",
  authenticate,
  requireAdmin,
  multerUploadVariantImages.array("images", 10),
  uploadVariantImages,
);
router.delete(
  "/:id/images/:imageId",
  authenticate,
  requireAdmin,
  deleteVariantImage,
);
router.patch(
  "/:id/images/:imageId/main",
  authenticate,
  requireAdmin,
  setVariantMainImage,
);
router.patch(
  "/:id/images/reorder",
  authenticate,
  requireAdmin,
  reorderVariantImages,
);

export default router;
