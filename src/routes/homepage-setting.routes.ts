import { Router } from "express";
import {
  getHomepageSettings,
  putHomepageSettings,
} from "../controller/homepage-setting.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireAdmin } from "../middleware/role.middleware";
import { validateUpdateHomepageSetting } from "../middleware/validate/homepage-setting.validate";

const router = Router();

router.get("/", getHomepageSettings);
router.put("/", authenticate, requireAdmin, validateUpdateHomepageSetting, putHomepageSettings);

export default router;
