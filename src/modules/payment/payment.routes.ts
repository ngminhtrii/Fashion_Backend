import { Router } from "express";
import { verifyVnpayPayment, vnpayIpn } from "./payment.controller";

const router = Router();

router.get("/vnpay/verify", verifyVnpayPayment);
router.get("/vnpay-ipn", vnpayIpn);

export default router;
