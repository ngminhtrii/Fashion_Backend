import { Router } from "express";
import {
  listShipperOrders,
  getShipperOrderById,
  getShipperDashboard,
  shipperAcceptOrder,
  shipperDeclineOrder,
  shipperStartDelivery,
  getShipperCodReconciliation,
  markDelivered,
  markDeliveryFailed,
} from "../controller/order.controller";
import { authenticate } from "../middleware/auth.middleware";
import { requireShipper } from "../middleware/role.middleware";
import { uploadDeliveryProof } from "../config/upload";

const router = Router();

router.use(authenticate, requireShipper);

router.get("/dashboard", getShipperDashboard);
router.get("/cod-reconciliation", getShipperCodReconciliation);
router.get("/orders", listShipperOrders);
router.get("/orders/:id", getShipperOrderById);
router.post("/orders/:id/accept", uploadDeliveryProof.single("proof"), shipperAcceptOrder);
router.post("/orders/:id/decline", shipperDeclineOrder);
router.post("/orders/:id/start", shipperStartDelivery);
router.post("/orders/:id/complete", uploadDeliveryProof.single("proof"), markDelivered);
router.post("/orders/:id/fail", markDeliveryFailed);

export default router;
