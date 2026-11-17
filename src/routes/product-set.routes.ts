import { Router } from "express";
import {
  createProductSet,
  deleteProductSet,
  deleteProductSetImage,
  getProductSetById,
  getProductSetBySlug,
  listProductSetImages,
  listProductSets,
  listProductSetsByProduct,
  syncProductSetImages,
  toggleProductSetStatus,
  updateProductSet,
  updateProductSetImageVisibility,
  uploadProductSetImages,
} from "../controller/product-set.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/role.middleware";
import {
  validateCreateProductSet,
  validateListProductSetsQuery,
  validateToggleProductSetStatus,
  validateUpdateProductSet,
  validateUpdateProductSetImageVisibility,
} from "../middleware/validate/product-set.validate";
import { uploadProductSetImages as multerUploadSetImages } from "../config/upload";

const router = Router();

/** Public */
router.get("/", validateListProductSetsQuery, listProductSets);
router.get("/slug/:slug", getProductSetBySlug);
router.get("/by-product/:productId", listProductSetsByProduct);
router.get("/:id", getProductSetById);

/** Admin — images (đặt trước /:id generic đã có GET) */
router.get(
  "/:id/images",
  authenticate,
  requireAdmin,
  listProductSetImages,
);
router.post(
  "/:id/images",
  authenticate,
  requireAdmin,
  multerUploadSetImages.array("images", 10),
  uploadProductSetImages,
);
router.patch(
  "/:id/images/visibility",
  authenticate,
  requireAdmin,
  validateUpdateProductSetImageVisibility,
  updateProductSetImageVisibility,
);
router.post(
  "/:id/images/sync",
  authenticate,
  requireAdmin,
  syncProductSetImages,
);
router.delete(
  "/:id/images/:imageId",
  authenticate,
  requireAdmin,
  deleteProductSetImage,
);

/** Admin — set CRUD */
router.post(
  "/",
  authenticate,
  requireAdmin,
  validateCreateProductSet,
  createProductSet,
);
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  validateUpdateProductSet,
  updateProductSet,
);
router.delete("/:id", authenticate, requireAdmin, deleteProductSet);
router.patch(
  "/:id/status",
  authenticate,
  requireAdmin,
  validateToggleProductSetStatus,
  toggleProductSetStatus,
);

export default router;
