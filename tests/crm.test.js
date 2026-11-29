import "dotenv/config";
import crypto from "crypto";
import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import { Customer } from "../src/models/Customer.js";
import { Order } from "../src/models/Order.js";
import { evaluateCustomerTier } from "../src/services/aiAgent.js";

const TEST_SECRET = "test_webhook_secret_123";

function signPayload(payload) {
  const raw = JSON.stringify(payload);
  const signature = crypto
    .createHmac("sha256", TEST_SECRET)
    .update(raw)
    .digest("base64");
  return { raw, signature };
}

beforeAll(async () => {
  process.env.WOO_WEBHOOK_SECRET = TEST_SECRET;
  process.env.NODE_ENV = "test";
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: "woocommerce_crm_test",
  });
  await Customer.deleteMany({});
  await Order.deleteMany({});
});

afterAll(async () => {
  await Customer.deleteMany({});
  await Order.deleteMany({});
  await mongoose.disconnect();
});

describe("Unit Tests: Customer Tier Classification", () => {
  test("classifies Standard, Loyal, and VIP tiers accurately", () => {
    expect(evaluateCustomerTier(500, 1)).toBe("Standard");
    expect(evaluateCustomerTier(1800, 1)).toBe("Loyal");
    expect(evaluateCustomerTier(400, 2)).toBe("Loyal");
    expect(evaluateCustomerTier(5500, 1)).toBe("VIP");
    expect(evaluateCustomerTier(1000, 5)).toBe("VIP");
  });
});

describe("E2E Integration Tests: WooCommerce Webhook -> CRM Pipeline", () => {
  const sampleOrder = {
    id: 1001,
    status: "processing",
    currency: "INR",
    total: "6000.00",
    customer_id: 42,
    billing: {
      first_name: "Aarav",
      last_name: "Sharma",
      email: "aarav@example.com",
      phone: "+919876543210",
    },
    line_items: [
      { name: "Wireless Mechanical Keyboard", quantity: 1, total: "6000.00" },
    ],
  };

  test("rejects webhook requests with invalid HMAC signature", async () => {
    const res = await request(app)
      .post("/api/webhooks/order-updated")
      .set("x-wc-webhook-signature", "invalid_signature")
      .send(sampleOrder);

    expect(res.status).toBe(403);
  });

  test("processes valid WooCommerce order, upgrades tier to VIP, and updates 360° profile", async () => {
    const { raw, signature } = signPayload(sampleOrder);

    // 1. Trigger Webhook
    const webhookRes = await request(app)
      .post("/api/webhooks/order-updated")
      .set("Content-Type", "application/json")
      .set("x-wc-webhook-signature", signature)
      .send(raw);

    expect(webhookRes.status).toBe(200);
    expect(webhookRes.body.data.tier).toBe("VIP");
    expect(webhookRes.body.data.totalSpent).toBe(6000);

    // 2. Verify Unified Customer Profile Endpoint
    const profileRes = await request(app).get(
      "/api/crm/customers/aarav@example.com",
    );
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.profile.tier).toBe("VIP");
    expect(profileRes.body.orders).toHaveLength(1);
    expect(profileRes.body.profile.interactions.length).toBeGreaterThanOrEqual(
      2,
    );

    // 3. Verify Analytics Endpoint
    const analyticsRes = await request(app).get("/api/crm/analytics");
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.summary.totalRevenue).toBe(6000);
  });
});
