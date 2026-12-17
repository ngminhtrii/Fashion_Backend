import { Router } from "express";
import {
  sendWeeklyNewProducts,
  unsubscribeWeeklyDigest,
} from "../controller/weekly-digest.controller";

const router = Router();

router.post("/weekly-new-products", sendWeeklyNewProducts);
router.get("/weekly-new-products/unsubscribe", unsubscribeWeeklyDigest);

export default router;
