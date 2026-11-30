# WooCommerce CRM System Integration

An event-driven backend service that synchronizes WooCommerce store events into a centralized MongoDB CRM, automates customer communications, and leverages an Agentic AI workflow (Google Gemini) to classify customer tiers and generate actionable store insights.

## 1. Scope & Architecture
* **Real-Time Ingestion (`POST /api/webhooks/order-updated`):** Listens for WooCommerce `order.updated` webhooks, validates payload authenticity via HMAC-SHA256 (`x-wc-webhook-signature`), and handles WooCommerce verification pings.
* **Unified Customer & Order Store (MongoDB + Mongoose):** Idempotently upserts `Customer` and `Order` documents, recalculating lifetime spend and order counts via MongoDB aggregation pipelines.
* **Agentic AI Intelligence (`src/services/aiAgent.js`):** Uses deterministic rules for tier classification (`Standard`, `Loyal`, `VIP`) paired with `gemini-3.8-flash / gemini-3.5-flash` structured JSON outputs to generate personalized customer status updates and strategic next-best-action insights for store owners.
* **CRM Analytics & Profile API (`src/routes/crm.js`):** Exposes REST endpoints for 360° customer views and store-wide revenue metrics.

## 2. Key Design Decisions & Assumptions
* **MongoDB over SQLite:** Chosen to natively model nested WooCommerce `line_items` and append-only customer `interactions` without rigid schema migrations.
* **Deterministic + Generative Hybrid AI:** Financial tier thresholds (`>= ₹5,000` or `>= 5 orders` for VIP) are computed deterministically for accuracy, while Gemini handles natural-language personalization and cross-sell recommendations—with a built-in fallback template if the LLM API is unreachable.
* **Guest Checkout Support:** Customers are uniquely keyed by lowercase `email` rather than `wooCustomerId` so guest checkouts merge seamlessly into unified profiles.
* **Revenue Calculation Assumption:** Only orders in `processing` or `completed` states count toward a customer's lifetime spend and tier upgrades.

## 3. Setup & Local Execution
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env`:
   ```env
   PORT=3000
   MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/woocommerce_crm?retryWrites=true&w=majority
   WOO_WEBHOOK_SECRET=your_secret_key
   GEMINI_API_KEY=your_gemini_api_key
   ```
3. Run automated unit & E2E tests:
   ```bash
   npm test
   ```
4. Start the server & simulate a live order:
   ```bash
   npm run dev
   node scripts/simulateWebhook.js
   ```

## 4. API Reference
* `POST /api/webhooks/order-updated` — Secure WooCommerce webhook receiver.
* `GET /api/crm/analytics` — Store revenue summary, tier breakdown, and recent orders.
* `GET /api/crm/customers?tier=VIP` — Filterable list of unified customer profiles.
* `GET /api/crm/customers/:email` — Complete 360° customer profile, order history, and AI interaction log.

## 5. Demo & Presentation
* **Project Presentation Slides:** [View Presentation](https://drive.google.com/file/d/1VH8NbiQ7xFAu3kNMAr6XocUZEevBmJMt/view?usp=sharing)
* **2-Minute Live Demo & Walkthrough Video:** [Watch Demo Video](https://drive.google.com/file/d/1Mm4mRV87vNWmJqmvFV5STMkUr9uU5Xn_/view?usp=sharing)
