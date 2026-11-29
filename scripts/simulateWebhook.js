// scripts/simulateWebhook.js
import "dotenv/config";
import crypto from "crypto";

const PORT = process.env.PORT || 3000;
const SECRET = process.env.WOO_WEBHOOK_SECRET;

const sampleOrder = {
  id: Math.floor(1000 + Math.random() * 9000),
  status: "processing",
  currency: "INR",
  total: "6500.00",
  customer_id: 108,
  billing: {
    first_name: "Rohan",
    last_name: "Naik",
    email: "rohan.naik@example.com",
    phone: "+919822012345",
  },
  line_items: [
    { name: "Noise-Cancelling Headphones", quantity: 1, total: "6500.00" },
  ],
};

const rawBody = JSON.stringify(sampleOrder);
const signature = crypto
  .createHmac("sha256", SECRET)
  .update(rawBody)
  .digest("base64");

const response = await fetch(
  `http://localhost:${PORT}/api/webhooks/order-updated`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-wc-webhook-signature": signature,
    },
    body: rawBody,
  },
);

const data = await response.json();
console.log("Webhook Response:", JSON.stringify(data, null, 2));
