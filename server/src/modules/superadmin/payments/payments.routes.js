import { Router } from "express";
import {
  getPaymentController,
  getPaymentSummaryController,
  listPaymentsController,
  recordGatewayTransactionController,
  updatePaymentController,
} from "./payments.controller.js";

const router = Router();

router.get("/summary", getPaymentSummaryController);
router.get("/", listPaymentsController);
router.get("/:id", getPaymentController);
router.post("/", recordGatewayTransactionController);
router.put("/:id", updatePaymentController);

export default router;
