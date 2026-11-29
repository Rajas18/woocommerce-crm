import express from "express";
import { verifyWooWebhook } from "../middleware/verifyWebhook.js";
import { syncOrderEvent } from "../services/crmService.js";

const router = express.Router();

router.post("/order-updated", verifyWooWebhook, async (req, res) => {
  // WooCommerce sends a lightweight ping with webhook_id when first registering a webhook
  if (req.body.webhook_id) {
    return res.status(200).json({ message: "Webhook endpoint verified" });
  }

  try {
    const result = await syncOrderEvent(req.body);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    console.error("Webhook processing error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
