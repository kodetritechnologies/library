import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import PaymentConfig from "@/lib/db/models/PaymentConfig";
import { getSuperAdminSession } from "@/lib/auth";
import { firstError, validatePaymentSettings } from "@/lib/settings-validation";

export async function GET() {
  const admin = await getSuperAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  await dbConnect();
  const doc = await PaymentConfig.findOne({ provider: "razorpay" }).lean();
  return NextResponse.json({
    status: 200,
    data: {
      isActive: Boolean(doc?.isActive),
      mode: doc?.mode || "test",
      testKeyId: doc?.testKeyId || "",
      testKeySecretSet: Boolean(doc?.testKeySecret),
      liveKeyId: doc?.liveKeyId || "",
      liveKeySecretSet: Boolean(doc?.liveKeySecret),
      webhookSecretSet: Boolean(doc?.webhookSecret),
      currency: doc?.currency || "INR",
    },
  });
}

export async function PUT(req: Request) {
  const admin = await getSuperAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  await dbConnect();
  const body = await req.json();

  const existing = await PaymentConfig.findOne({ provider: "razorpay" });

  const errors = validatePaymentSettings(
    {
      isActive: Boolean(body.isActive),
      mode: body.mode === "live" ? "live" : "test",
      testKeyId: body.testKeyId ?? existing?.testKeyId,
      testKeySecret: body.testKeySecret,
      liveKeyId: body.liveKeyId ?? existing?.liveKeyId,
      liveKeySecret: body.liveKeySecret,
      webhookSecret: body.webhookSecret,
      currency: body.currency ?? existing?.currency ?? "INR",
    },
    {
      testKeySecretSet: Boolean(existing?.testKeySecret),
      liveKeySecretSet: Boolean(existing?.liveKeySecret),
    }
  );
  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { message: firstError(errors), errors },
      { status: 400 }
    );
  }

  const update: Record<string, unknown> = {
    provider: "razorpay",
    isActive: Boolean(body.isActive),
    mode: body.mode === "live" ? "live" : "test",
    testKeyId: String(body.testKeyId ?? existing?.testKeyId ?? "").trim(),
    liveKeyId: String(body.liveKeyId ?? existing?.liveKeyId ?? "").trim(),
    currency: String(body.currency || "INR").trim().toUpperCase(),
  };

  if (body.testKeySecret && String(body.testKeySecret).trim().length > 0) {
    update.testKeySecret = String(body.testKeySecret).trim();
  }
  if (body.liveKeySecret && String(body.liveKeySecret).trim().length > 0) {
    update.liveKeySecret = String(body.liveKeySecret).trim();
  }
  if (body.webhookSecret && String(body.webhookSecret).trim().length > 0) {
    update.webhookSecret = String(body.webhookSecret).trim();
  }

  await PaymentConfig.findOneAndUpdate(
    { provider: "razorpay" },
    { $set: update },
    { upsert: true, new: true }
  );

  return NextResponse.json({
    status: 200,
    message: "Razorpay settings saved successfully!",
  });
}
