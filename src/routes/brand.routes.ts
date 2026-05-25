import { Router } from "express";
import {
  getBrands,
  getDeletedBrands,
  getBrandById,
  createBrand,
  updateBrand,
  uploadBrandLogo,
  removeBrandLogo,
  deleteBrand,
  restoreBrand,
  toggleBrandStatus,
} from "../controller/brand.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/role.middleware";
import { uploadBrandLogo as uploadBrandLogoMulter } from "../config/upload";
import {
  validateCreateBrand,
  validateGetBrandsQuery,
  validateToggleBrandStatus,
  validateUpdateBrand,
} from "../middleware/validate/brand.validate";

const router = Router();

router.get("/", validateGetBrandsQuery, getBrands);
router.get("/deleted", authenticate, requireAdmin, getDeletedBrands);
router.get("/:id", getBrandById);
router.post(
  "/",
  authenticate,
  requireAdmin,
  validateCreateBrand,
  createBrand,
);
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  validateUpdateBrand,
  updateBrand,
);
router.put(
  "/:id/logo",
  authenticate,
  requireAdmin,
  uploadBrandLogoMulter.single("logo"),
  uploadBrandLogo,
);
router.delete("/:id/logo", authenticate, requireAdmin, removeBrandLogo);
router.delete("/:id", authenticate, requireAdmin, deleteBrand);
router.post("/:id/restore", authenticate, requireAdmin, restoreBrand);
router.patch(
  "/:id/status",
  authenticate,
  requireAdmin,
  validateToggleBrandStatus,
  toggleBrandStatus,
);

export default router;
