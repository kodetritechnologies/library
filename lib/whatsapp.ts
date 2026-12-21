import dbConnect from "./db/dbConnect";
import Setting from "./db/models/Setting";
import { formatWhatsAppUrl } from "./booking-utils";

export interface WhatsAppSendResult {
  sent: boolean;
  provider: "meta-cloud-api" | "wa-link-fallback";
  fallbackUrl?: string;
  error?: string;
}

function parseItems(items: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of items) {
    const idx = row.indexOf("=");
    if (idx > 0) out[row.slice(0, idx)] = row.slice(idx + 1);
  }
  return out;
}

async function getWhatsAppConfig(): Promise<{
  isActive: boolean;
  phoneNumberId: string;
  accessToken: string;
}> {
  try {
    await dbConnect();
    const doc = await Setting.findOne({ slug: "whatsapp_config" }).lean();
    const map = parseItems(doc?.items || []);
    const dbActive = map.isActive === "true";
    const phoneNumberId =
      (dbActive ? map.phoneNumberId : "") ||
      process.env.WHATSAPP_PHONE_NUMBER_ID ||
      "";
    const accessToken =
      (dbActive ? map.accessToken : "") ||
      process.env.WHATSAPP_ACCESS_TOKEN ||
      "";
    return {
      isActive: Boolean(phoneNumberId && accessToken),
      phoneNumberId,
      accessToken,
    };
  } catch {
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || "";
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN || "";
    return {
      isActive: Boolean(phoneNumberId && accessToken),
      phoneNumberId,
      accessToken,
    };
  }
}

/**
 * Sends a WhatsApp message using Meta WhatsApp Business Cloud API.
 * Reads credentials from MongoDB (Admin -> Settings) first, then falls back to .env.
 * If neither is configured, returns a ready-to-use wa.me deep link fallback.
 */
export async function sendWhatsAppMessage(
  phone: string,
  message: string
): Promise<WhatsAppSendResult> {
  const digits = String(phone || "").replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const fallbackUrl = formatWhatsAppUrl(phone, message);

  const cfg = await getWhatsAppConfig();
  if (!cfg.isActive || !normalized) {
    return {
      sent: false,
      provider: "wa-link-fallback",
      fallbackUrl,
    };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${cfg.phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: normalized,
          type: "text",
          text: { body: message },
        }),
      }
    );

    if (!res.ok) {
      const text = await res.text();
      return {
        sent: false,
        provider: "meta-cloud-api",
        fallbackUrl,
        error: text,
      };
    }

    return { sent: true, provider: "meta-cloud-api" };
  } catch (err) {
    return {
      sent: false,
      provider: "meta-cloud-api",
      fallbackUrl,
      error: err instanceof Error ? err.message : "WhatsApp API error",
    };
  }
}
