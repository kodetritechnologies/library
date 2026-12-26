import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Admin from "@/lib/db/models/Admin";
import Customer from "@/lib/db/models/Customer";
import { generateToken } from "@/lib/jwt";
import { ADMIN_COOKIE, CUSTOMER_COOKIE } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyOtpHash } from "@/lib/helpers/otp";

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

    const isValidOtpLength = otp.length === 6;

    if (type === "admin") {
      if (!email || !isValidOtpLength) {
        return NextResponse.json(
          { message: "Valid email and 6-digit OTP are required." },
          { status: 400 }
        );
      }

      const idRl = checkRateLimit(`otp-verify:admin:${email}`, 8, 60_000);
      if (!idRl.allowed) {
        return NextResponse.json(
          { message: "Too many verification attempts. Please wait a minute." },
          { status: 429 }
        );
      }

      const admin = await Admin.findOne({ email, deletedAt: null });
      const isExpired =
        !admin?.otpExpiresAt || admin.otpExpiresAt.getTime() < Date.now();
      if (!admin || admin.isActive === false || !admin.otp || isExpired) {
        return NextResponse.json(
          { message: "Invalid or expired OTP. Please try again." },
          { status: 400 }
        );
      }

      if (!verifyOtpHash(admin.otp, otp)) {
        const nextAttempts = (admin.otpAttempts || 0) + 1;
        admin.otpAttempts = nextAttempts;
        if (nextAttempts >= 5) {
          admin.otp = undefined;
          admin.otpExpiresAt = undefined;
          admin.otpAttempts = 0;
        }
        await admin.save();
        return NextResponse.json(
          { message: "Invalid or expired OTP. Please try again." },
          { status: 400 }
        );
      }

      admin.otp = undefined;
      admin.otpExpiresAt = undefined;
      admin.otpAttempts = 0;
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

      const isProd = process.env.NODE_ENV === "production";
      res.cookies.set(ADMIN_COOKIE, token, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      return res;
    }

    if ((!phone && !email) || !isValidOtpLength) {
      return NextResponse.json(
        { message: "Valid mobile/email and 6-digit OTP are required." },
        { status: 400 }
      );
    }

    const idRl = checkRateLimit(
      `otp-verify:customer:${phone || email}`,
      8,
      60_000
    );
    if (!idRl.allowed) {
      return NextResponse.json(
        { message: "Too many verification attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const customer = phone
      ? await Customer.findOne({ phone, deletedAt: null })
      : await Customer.findOne({ email, deletedAt: null });

    const isCustomerOtpExpired =
      !customer?.otpExpiresAt || customer.otpExpiresAt.getTime() < Date.now();
    if (
      !customer ||
      customer.isActive === false ||
      !customer.otp ||
      isCustomerOtpExpired
    ) {
      return NextResponse.json(
        { message: "Invalid or expired OTP. Please try again." },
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
        { message: "Invalid or expired OTP. Please try again." },
        { status: 400 }
      );
    }

    customer.otp = undefined;
    customer.otpExpiresAt = undefined;
    customer.otpAttempts = 0;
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

    const isProd = process.env.NODE_ENV === "production";
    res.cookies.set(CUSTOMER_COOKIE, token, {
      httpOnly: true,
      secure: isProd,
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
