import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export function evaluateCustomerTier(totalSpent, orderCount) {
  if (totalSpent >= 5000 || orderCount >= 5) return "VIP";
  if (totalSpent >= 1500 || orderCount >= 2) return "Loyal";
  return "Standard";
}

export async function generateAgenticResponse({
  name,
  orderId,
  status,
  tier,
  totalSpent,
  items = [],
}) {
  const itemSummary = items.length
    ? items.map((i) => `${i.quantity}x ${i.name}`).join(", ")
    : "recent items";

  const fallback = {
    customerMessage: `Hi ${name || "there"}, your Order #${orderId} (${itemSummary}) is now ${status}.`,
    crmInsight: `${tier} customer (Lifetime Spend: ₹${totalSpent}). Follow up after delivery.`,
  };

  if (!process.env.GEMINI_API_KEY || process.env.NODE_ENV === "test") {
    return fallback;
  }

  const prompt = `
    You are an autonomous e-commerce CRM AI agent. Analyze this WooCommerce order event and return JSON:
    1. "customerMessage": A warm, personalized status update (under 40 words) for the customer. Highlight tier benefits if Loyal or VIP.
    2. "crmInsight": A concise 1-sentence strategic recommendation for the store owner (e.g., cross-sell item, loyalty reward, or retention check).

    Customer: ${name || "Customer"}
    Tier: ${tier}
    Lifetime Spend: ₹${totalSpent}
    Order: #${orderId} (${status})
    Items: ${itemSummary}
  `;

    const modelsToTry = [
      "gemini-3.8-flash",
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-flash-latest",
    ];


  for (const modelName of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              customerMessage: { type: Type.STRING },
              crmInsight: { type: Type.STRING },
            },
            required: ["customerMessage", "crmInsight"],
          },
        },
      });

      return JSON.parse(response.text);
    } catch (err) {
      console.warn(`Model ${modelName} unavailable, trying next...`);
    }
  }

  console.error("All Gemini models unavailable, using deterministic fallback.");
  return fallback;
}
