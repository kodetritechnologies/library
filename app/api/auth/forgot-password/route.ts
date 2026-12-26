import crypto from "crypto";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Customer from "@/lib/db/models/Customer";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendWhatsAppMessage } from "@/lib/whatsapp";
import { sendEmail } from "@/lib/email";
import { hashOtp } from "@/lib/helpers/otp";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`forgot:${ip}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: "Too many requests. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    await dbConnect();
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ message: "Email is required" }, { status: 400 });
    }

    const customer = await Customer.findOne({ email, deletedAt: null });
    if (!customer) {
      // Avoid account enumeration
      return NextResponse.json({
        message: "If this email exists, an OTP has been generated.",
      });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    customer.otp = hashOtp(otp);
    customer.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    customer.otpAttempts = 0;
    await customer.save();

    if (customer.phone) {
      await sendWhatsAppMessage(
        customer.phone,
        `Your Apna Abhyas Indore password reset OTP is ${otp}. Valid for 10 minutes.`
      );
    }

    if (customer.email && !customer.email.endsWith("@otp.apnaabhyasindore.com")) {
      await sendEmail({
        to: customer.email,
        subject: "Password Reset OTP — Apna Abhyas Indore",
        text: `Your Apna Abhyas Indore password reset OTP is ${otp}. Valid for 10 minutes. If you did not request this, ignore this email.`,
      });
    }

    const allowDevOtp =
      process.env.NODE_ENV !== "production" &&
      process.env.ALLOW_DEV_OTP_RESPONSE === "true";
    return NextResponse.json({
      message: "If this email exists, an OTP has been generated.",
      ...(allowDevOtp ? { devOtp: otp } : {}),
    });
  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);
    return NextResponse.json(
      { message: "Failed to process forgot password request" },
      { status: 500 }
    );
  }
}
