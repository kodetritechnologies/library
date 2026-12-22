import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/db/dbConnect";
import Customer from "@/lib/db/models/Customer";
import { verifyOtpHash } from "@/lib/helpers/otp";

export async function POST(req: Request) {
  try {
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

    const customer = await Customer.findOne({ email, deletedAt: null });
    if (
      !customer ||
      !customer.otp ||
      !verifyOtpHash(customer.otp, otp) ||
      !customer.otpExpiresAt ||
      customer.otpExpiresAt.getTime() < Date.now()
    ) {
      return NextResponse.json(
        { message: "Invalid or expired OTP" },
        { status: 400 }
      );
    }

    customer.password = await bcrypt.hash(newPassword, 10);
    customer.otp = undefined;
    customer.otpExpiresAt = undefined;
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
