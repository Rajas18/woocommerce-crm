import crypto from "crypto";

export function verifyWooWebhook(req, res, next) {
  const signature = req.headers["x-wc-webhook-signature"];
  const secret = process.env.WOO_WEBHOOK_SECRET;

  if (!signature || !secret) {
    return res
      .status(401)
      .json({ error: "Missing webhook signature or secret" });
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(req.rawBody)
    .digest("base64");

  if (signature !== expectedSignature) {
    return res.status(403).json({ error: "Invalid webhook signature" });
  }

  next();
}
