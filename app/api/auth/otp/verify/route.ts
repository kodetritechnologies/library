import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Admin from "@/lib/db/models/Admin";
import Customer from "@/lib/db/models/Customer";
import { generateToken } from "@/lib/jwt";
import { ADMIN_COOKIE, CUSTOMER_COOKIE } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`otp-verify:${ip}`, 12, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: "Too many verification attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    await dbConnect();
    const body = await req.json();
    const type = body.type === "admin" ? "admin" : "customer";
    const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").replace(/\D/g, "").trim();

    const isDev = (process.env.NODE_ENV || "development").trim().toLowerCase() !== "production";
    const isValidOtpLength = isDev
      ? otp.length === 4 || otp.length === 6
      : otp.length === 6;

    if (type === "admin") {
      if (!email || !isValidOtpLength) {
        return NextResponse.json(
          { message: isDev ? "Valid email and 4-digit OTP are required." : "Valid email and 6-digit OTP are required." },
          { status: 400 }
        );
      }

      const admin = await Admin.findOne({ email, deletedAt: null });
      if (
        !admin ||
        admin.isActive === false ||
        !admin.otp ||
        admin.otp !== otp ||
        !admin.otpExpiresAt ||
        admin.otpExpiresAt.getTime() < Date.now()
      ) {
        return NextResponse.json(
          { message: "Invalid or expired OTP. Please try again." },
          { status: 400 }
        );
      }

      admin.otp = undefined;
      admin.otpExpiresAt = undefined;
      await admin.save();

      const resolvedRole = admin.role === "staff" ? "staff" : "admin";
      const token = generateToken({
        id: String(admin._id),
        email: admin.email,
        name: admin.name,
        role: resolvedRole,
      });

      const res = NextResponse.json({
        message: "Admin login successful!",
        user: {
          id: String(admin._id),
          name: admin.name,
          email: admin.email,
          role: resolvedRole,
        },
      });

      const isHttps = req.headers.get("x-forwarded-proto") === "https";
      res.cookies.set(ADMIN_COOKIE, token, {
        httpOnly: true,
        secure: isHttps,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      return res;
    }

    if ((!phone && !email) || !isValidOtpLength) {
      return NextResponse.json(
        { message: isDev ? "Valid mobile/email and 4-digit OTP are required." : "Valid mobile/email and 6-digit OTP are required." },
        { status: 400 }
      );
    }

    const customer = phone
      ? await Customer.findOne({ phone, deletedAt: null })
      : await Customer.findOne({ email, deletedAt: null });

    if (
      !customer ||
      !customer.otp ||
      customer.otp !== otp ||
      !customer.otpExpiresAt ||
      customer.otpExpiresAt.getTime() < Date.now()
    ) {
      return NextResponse.json(
        { message: "Invalid or expired OTP. Please try again." },
        { status: 400 }
      );
    }

    customer.otp = undefined;
    customer.otpExpiresAt = undefined;
    await customer.save();

    const token = generateToken({
      id: String(customer._id),
      email: customer.email,
      name: customer.name,
      role: "customer",
    });

    const res = NextResponse.json({
      message: "Signed in successfully!",
      user: {
        id: String(customer._id),
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: "customer",
      },
    });

    const isHttps = req.headers.get("x-forwarded-proto") === "https";
    res.cookies.set(CUSTOMER_COOKIE, token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (error) {
    console.error("OTP VERIFY ERROR:", error);
    return NextResponse.json(
      { message: "Failed to verify OTP" },
      { status: 500 }
    );
  }
}
