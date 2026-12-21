import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import PaymentConfig from "@/lib/db/models/PaymentConfig";
import { resolvePaymentMode } from "@/lib/payment-mode";

export async function GET() {
  try {
    await dbConnect();
    const settings = await PaymentConfig.findOne({ provider: "razorpay" }).lean();
    const effectiveMode = resolvePaymentMode(settings?.mode);
    const isLive = effectiveMode === "live";

    const envKeyId = isLive
      ? process.env.RAZORPAY_LIVE_KEY_ID || process.env.RAZORPAY_KEY_ID || ""
      : process.env.RAZORPAY_TEST_KEY_ID || process.env.RAZORPAY_KEY_ID || "";

    if (!settings || !settings.isActive) {
      return NextResponse.json({
        success: true,
        isActive: Boolean(envKeyId),
        mode: effectiveMode,
        keyId: envKeyId,
        currency: settings?.currency || "INR",
        demoAvailable: !isLive && !envKeyId,
      });
    }

    const keyId = (isLive ? settings.liveKeyId : settings.testKeyId) || envKeyId;

    return NextResponse.json({
      success: true,
      isActive: settings.isActive && Boolean(keyId),
      mode: effectiveMode,
      keyId: keyId || "",
      currency: settings.currency || "INR",
      demoAvailable: !isLive && !keyId,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to load payment config";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
