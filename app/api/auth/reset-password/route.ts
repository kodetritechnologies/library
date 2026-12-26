import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/db/dbConnect";
import Customer from "@/lib/db/models/Customer";
import { verifyOtpHash } from "@/lib/helpers/otp";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipRl = checkRateLimit(`reset-pw:${ip}`, 10, 60_000);
    if (!ipRl.allowed) {
      return NextResponse.json(
        { message: "Too many password reset attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    await dbConnect();
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();
    const newPassword = String(body.newPassword || "");

    if (!email || !otp || newPassword.length < 6) {
      return NextResponse.json(
        { message: "Email, OTP, and a password of at least 6 characters are required" },
        { status: 400 }
      );
    }

    const idRl = checkRateLimit(`reset-pw:email:${email}`, 5, 60_000);
    if (!idRl.allowed) {
      return NextResponse.json(
        { message: "Too many password reset attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const customer = await Customer.findOne({ email, deletedAt: null });
    const isExpired =
      !customer?.otpExpiresAt || customer.otpExpiresAt.getTime() < Date.now();
    if (!customer || !customer.otp || isExpired) {
      return NextResponse.json(
        { message: "Invalid or expired OTP" },
        { status: 400 }
      );
    }

    if (!verifyOtpHash(customer.otp, otp)) {
      const nextAttempts = (customer.otpAttempts || 0) + 1;
      customer.otpAttempts = nextAttempts;
      if (nextAttempts >= 5) {
        customer.otp = undefined;
        customer.otpExpiresAt = undefined;
        customer.otpAttempts = 0;
      }
      await customer.save();
      return NextResponse.json(
        { message: "Invalid or expired OTP" },
        { status: 400 }
      );
    }

    customer.password = await bcrypt.hash(newPassword, 10);
    customer.otp = undefined;
    customer.otpExpiresAt = undefined;
    customer.otpAttempts = 0;
    await customer.save();

    return NextResponse.json({
      message: "Password reset successfully! You can now sign in.",
    });
  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);
    return NextResponse.json(
      { message: "Failed to reset password" },
      { status: 500 }
    );
  }
}
