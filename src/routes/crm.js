import express from "express";
import { Customer } from "../models/Customer.js";
import { Order } from "../models/Order.js";

const router = express.Router();

// GET /api/crm/analytics - Revenue summary, tier distribution & recent orders
router.get("/analytics", async (req, res) => {
  try {
    const [revenueStats, tierBreakdown, recentOrders] = await Promise.all([
      Order.aggregate([
        { $match: { status: { $in: ["processing", "completed"] } } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$total" },
            totalOrders: { $sum: 1 },
            avgOrderValue: { $avg: "$total" },
          },
        },
      ]),
      Customer.aggregate([
        {
          $group: {
            _id: "$tier",
            customerCount: { $sum: 1 },
            tierRevenue: { $sum: "$totalSpent" },
          },
        },
      ]),
      Order.find()
        .sort({ updatedAt: -1 })
        .limit(5)
        .select("wooOrderId customerEmail status total updatedAt"),
    ]);

        res.json({
          success: true,
          summary: revenueStats[0] || {
            totalRevenue: 0,
            totalOrders: 0,
            avgOrderValue: 0,
          },
          tiers: tierBreakdown,
          recentOrders,
        });

  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to fetch analytics", details: err.message });
  }
});

// GET /api/crm/customers - List unified customer profiles (optional ?tier=VIP filter)
router.get("/customers", async (req, res) => {
  try {
    const filter = req.query.tier ? { tier: req.query.tier } : {};
    const customers = await Customer.find(filter)
      .sort({ totalSpent: -1 })
      .select("-interactions");

    res.json({ success: true, count: customers.length, data: customers });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to fetch customers", details: err.message });
  }
});

// GET /api/crm/customers/:email - Full 360° profile with order history & AI insights
router.get("/customers/:email", async (req, res) => {
  try {
    const email = req.params.email.toLowerCase();
    const customer = await Customer.findOne({ email });

    if (!customer) {
      return res.status(404).json({ error: "Customer profile not found" });
    }

    const orders = await Order.find({ customerEmail: email }).sort({
      createdAt: -1,
    });

    res.json({
      success: true,
      profile: customer,
      orders,
    });
  } catch (err) {
    res
      .status(500)
      .json({
        error: "Failed to fetch customer profile",
        details: err.message,
      });
  }
});

export default router;
