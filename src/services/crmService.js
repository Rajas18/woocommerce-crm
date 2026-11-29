import { Customer } from "../models/Customer.js";
import { Order } from "../models/Order.js";
import { evaluateCustomerTier, generateAgenticResponse } from "./aiAgent.js";
import { sendCustomerNotification } from "./notificationService.js";

export async function syncOrderEvent(orderPayload) {
  const {
    id: wooOrderId,
    status,
    total,
    currency,
    billing,
    customer_id,
    line_items = [],
  } = orderPayload;
  const email = billing.email.toLowerCase();
  const orderTotal = parseFloat(total);

  // 1. Upsert Unified Customer Profile
  const customer = await Customer.findOneAndUpdate(
    { email },
    {
      $set: {
        wooCustomerId: customer_id || undefined,
        firstName: billing.first_name,
        lastName: billing.last_name,
        phone: billing.phone,
      },
    },
    { upsert: true, new: true },
  );

  // 2. Upsert Order Lifecycle Record
  const mappedItems = line_items.map((item) => ({
    name: item.name,
    quantity: item.quantity,
    total: item.total,
  }));

  await Order.findOneAndUpdate(
    { wooOrderId },
    {
      $set: {
        customer: customer._id,
        customerEmail: email,
        status,
        total: orderTotal,
        currency: currency || "INR",
        lineItems: mappedItems,
      },
    },
    { upsert: true, new: true },
  );

  // 3. Aggregate Lifetime Spend & Order Count
  const stats = await Order.aggregate([
    {
      $match: {
        customerEmail: email,
        status: { $in: ["processing", "completed"] },
      },
    },
    { $group: { _id: null, count: { $sum: 1 }, spent: { $sum: "$total" } } },
  ]);

  const orderCount = stats[0]?.count || 0;
  const totalSpent = stats[0]?.spent || 0;
  const newTier = evaluateCustomerTier(totalSpent, orderCount);

  // Save financial metrics immediately so profile is never stale while AI runs
  customer.totalSpent = totalSpent;
  customer.orderCount = orderCount;
  customer.tier = newTier;
  await customer.save();

  // 4. Run Agentic AI Analysis
  const aiResult = await generateAgenticResponse({
    name: billing.first_name,
    orderId: wooOrderId,
    status,
    tier: newTier,
    totalSpent,
    items: mappedItems,
  });

  // 5. Dispatch Automated Notification
  await sendCustomerNotification({
    to: email,
    subject: `Order #${wooOrderId} Update: ${status.toUpperCase()}`,
    text: aiResult.customerMessage,
  });

  // 6. Append AI & Notification Audit Trail
  customer.interactions.push(
    {
      type: "notification",
      message: `Order #${wooOrderId} (${status}) -> ${aiResult.customerMessage}`,
    },
    { type: "ai_insight", message: aiResult.crmInsight },
  );
  await customer.save();

  return {
    email,
    status,
    tier: newTier,
    totalSpent,
    customerMessage: aiResult.customerMessage,
    crmInsight: aiResult.crmInsight,
  };
}
