import { Router } from "express";
import { uploadBannerImage } from "../controller/admin-upload.controller";
import { uploadSiteBanner } from "../config/upload";

const router = Router();

router.post(
  "/uploads/banner",
  uploadSiteBanner.single("file"),
  uploadBannerImage,
);

export default router;
