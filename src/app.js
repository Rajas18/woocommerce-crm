import express from "express";
import webhookRoutes from "./routes/webhooks.js";
import crmRoutes from "./routes/crm.js";

const app = express();

// Capture raw buffer so HMAC-SHA256 verification matches WooCommerce's exact payload bytes
app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/webhooks", webhookRoutes);
app.use("/api/crm", crmRoutes);

export default app;
