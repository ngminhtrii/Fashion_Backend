import { Router } from "express";
import {
  getCoupons,
  getPublicCoupons,
  getCouponById,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  restoreCoupon,
  collectCoupon,
  getMyCoupons,
  validateCoupon,
} from "../controller/coupon.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/role.middleware";
import { uploadCouponImage } from "../config/upload";

const router = Router();

router.get("/public", getPublicCoupons);
router.get("/", authenticate, getCoupons);
router.get("/my-coupons", authenticate, getMyCoupons);
router.post("/collect", authenticate, collectCoupon);
router.post("/validate", authenticate, validateCoupon);
router.get("/:id", authenticate, requireAdmin, getCouponById);
router.post(
  "/",
  authenticate,
  requireAdmin,
  uploadCouponImage.single("image"),
  createCoupon,
);
router.put(
  "/:id",
  authenticate,
  requireAdmin,
  uploadCouponImage.single("image"),
  updateCoupon,
);
router.delete("/:id", authenticate, requireAdmin, deleteCoupon);
router.post("/:id/restore", authenticate, requireAdmin, restoreCoupon);

export default router;
