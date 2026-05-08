import { Router } from "express";
import {
  getBrands,
  getDeletedBrands,
  getBrandById,
  createBrand,
  updateBrand,
  removeBrandLogo,
  deleteBrand,
  restoreBrand,
  toggleBrandStatus,
} from "../controller/brand.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/role.middleware";
import { uploadBrandLogo } from "../config/cloudinary";

const router = Router();

router.get("/", getBrands);
router.get("/deleted", authenticate, requireAdmin, getDeletedBrands);
router.get("/:id", getBrandById);
router.post(
  "/",
  authenticate,
  requireAdmin,
  uploadBrandLogo.single("logo"),
  createBrand,
);
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  uploadBrandLogo.single("logo"),
  updateBrand,
);
router.delete("/:id/logo", authenticate, requireAdmin, removeBrandLogo);
router.delete("/:id", authenticate, requireAdmin, deleteBrand);
router.post("/:id/restore", authenticate, requireAdmin, restoreBrand);
router.patch("/:id/status", authenticate, requireAdmin, toggleBrandStatus);

export default router;
