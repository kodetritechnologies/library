import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Admin from "@/lib/db/models/Admin";
import Customer from "@/lib/db/models/Customer";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendWhatsAppMessage } from "@/lib/whatsapp";
import { sendEmail } from "@/lib/email";
import { hashOtp } from "@/lib/helpers/otp";
import { findValidReferrer } from "@/lib/helpers/referral";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`otp-send:${ip}`, 8, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: "Too many OTP requests. Please wait a minute." },
        { status: 429 }
      );
    }

    await dbConnect();
    const body = await req.json();
    const type = body.type === "admin" ? "admin" : "customer";
    const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
    const emailInput = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();

    if (type === "admin") {
      if (!emailInput) {
        return NextResponse.json(
          { message: "Please enter your admin or staff email address." },
          { status: 400 }
        );
      }

      const idRl = checkRateLimit(`otp-send:admin:${emailInput}`, 4, 60_000);
      if (!idRl.allowed) {
        return NextResponse.json(
          { message: "Too many OTP requests for this email. Please wait a minute." },
          { status: 429 }
        );
      }

      let admin = await Admin.findOne({ email: emailInput, deletedAt: null });
      if (!admin) {
        await ensureSeeded();
        admin = await Admin.findOne({ email: emailInput, deletedAt: null });
      }
      if (!admin || admin.isActive === false) {
        return NextResponse.json(
          { message: "No active admin or staff account found for this email." },
          { status: 404 }
        );
      }

      const isDev = (process.env.NODE_ENV || "development").trim().toLowerCase() !== "production";
      const otp = isDev ? "123456" : String(crypto.randomInt(100000, 1000000));
      admin.otp = hashOtp(otp);
      admin.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await admin.save();

      const mailRes = await sendEmail({
        to: admin.email,
        subject: "Admin Login OTP — Apna Abhyas Indore",
        text: `Your Apna Abhyas Indore Admin Panel login OTP is ${otp}. Valid for 10 minutes. Do not share this code with anyone.`,
        html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #eadfcd;border-radius:12px;">
          <h2 style="color:#5a0b0d;margin:0 0 12px;">Apna Abhyas Indore • Admin Panel</h2>
          <p style="margin:0 0 16px;color:#3b2c24;">Use this OTP to sign in to your ${admin.role === "staff" ? "Staff" : "Admin"} account:</p>
          <div style="font-size:28px;font-weight:700;letter-spacing:6px;color:#5a0b0d;background:#faf7f2;padding:14px;border-radius:8px;text-align:center;">${otp}</div>
          <p style="margin:16px 0 0;font-size:13px;color:#6e584a;">This OTP is valid for 10 minutes. Never share it with anyone.</p>
        </div>`,
      });

      if (!isDev && !mailRes.sent) {
        return NextResponse.json(
          { message: "Unable to send OTP email right now. Please check SMTP settings or try again." },
          { status: 503 }
        );
      }

      return NextResponse.json({
        message: "OTP sent successfully!",
        identifier: admin.email,
        otpLength: 6,
      });
    }

    if (!phone && !emailInput) {
      return NextResponse.json(
        { message: "Please enter a 10-digit WhatsApp/Mobile number or Email." },
        { status: 400 }
      );
    }
    if (phone && phone.length !== 10) {
      return NextResponse.json(
        { message: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const targetKey = phone || emailInput;
    const targetRl = checkRateLimit(`otp-send:customer:${targetKey}`, 4, 60_000);
    if (!targetRl.allowed) {
      return NextResponse.json(
        { message: "Too many OTP requests for this account. Please wait a minute." },
        { status: 429 }
      );
    }

    let customer = phone
      ? await Customer.findOne({ phone, deletedAt: null })
      : null;
    if (!customer && emailInput) {
      customer = await Customer.findOne({ email: emailInput, deletedAt: null });
    }

    if (!customer) {
      const derivedEmail =
        emailInput || `${phone}@otp.apnaabhyasindore.com`;
      const randomSecret = crypto.randomBytes(24).toString("hex");
      const hashedPassword = await bcrypt.hash(randomSecret, 10);
      const refInput = String(body.referralCode || "").trim().toUpperCase();
      const referrer = refInput
        ? await findValidReferrer(refInput, undefined, derivedEmail)
        : null;
      customer = await Customer.create({
        name: name || (phone ? `Student ${phone.slice(-4)}` : emailInput.split("@")[0]),
        email: derivedEmail,
        phone: phone || "",
        password: hashedPassword,
        referredBy: referrer?.referralCode || "",
        isActive: true,
      });
    } else if (name && customer.name.startsWith("Student ")) {
      customer.name = name;
    }

    if (!customer.isActive) {
      return NextResponse.json(
        { message: "Account is deactivated. Please contact the library." },
        { status: 403 }
      );
    }

    const isDev = (process.env.NODE_ENV || "development").trim().toLowerCase() !== "production";
    const otp = isDev ? "123456" : String(crypto.randomInt(100000, 1000000));
    customer.otp = hashOtp(otp);
    customer.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    if (phone && !customer.phone) customer.phone = phone;
    await customer.save();

    let delivery: "whatsapp" | "email" | "both" | "dev" = "dev";
    let sentViaWhatsApp = false;
    let sentViaEmail = false;

    if (customer.phone) {
      const waRes = await sendWhatsAppMessage(
        customer.phone,
        `Your Apna Abhyas Indore login OTP is ${otp}. Valid for 10 minutes. Do not share this code.`
      );
      if (waRes.sent) sentViaWhatsApp = true;
    }

    const canEmail =
      customer.email && !customer.email.endsWith("@otp.apnaabhyasindore.com");
    if (canEmail) {
      const mailRes = await sendEmail({
        to: customer.email,
        subject: "Your Login OTP — Apna Abhyas Indore",
        text: `Your Apna Abhyas Indore login OTP is ${otp}. Valid for 10 minutes. Do not share this code with anyone.`,
        html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #eadfcd;border-radius:12px;">
          <h2 style="color:#5a0b0d;margin:0 0 12px;">Apna Abhyas Indore</h2>
          <p style="margin:0 0 16px;color:#3b2c24;">Use the following 6-digit OTP to sign in to your account:</p>
          <div style="font-size:28px;font-weight:700;letter-spacing:6px;color:#5a0b0d;background:#faf7f2;padding:14px;border-radius:8px;text-align:center;">${otp}</div>
          <p style="margin:16px 0 0;font-size:13px;color:#6e584a;">This OTP is valid for 10 minutes. Do not share this code with anyone.</p>
        </div>`,
      });
      if (mailRes.sent) sentViaEmail = true;
    }

    if (!isDev && !sentViaWhatsApp && !sentViaEmail) {
      return NextResponse.json(
        { message: "Could not deliver OTP via WhatsApp or Email. Please try again later." },
        { status: 503 }
      );
    }

    if (sentViaWhatsApp && sentViaEmail) delivery = "both";
    else if (sentViaWhatsApp) delivery = "whatsapp";
    else if (sentViaEmail) delivery = "email";

    return NextResponse.json({
      message:
        delivery === "both"
          ? "OTP sent to your WhatsApp and Email!"
          : delivery === "whatsapp"
            ? "OTP sent to your WhatsApp number!"
            : delivery === "email"
              ? "OTP sent to your Email address!"
              : "OTP sent successfully!",
      identifier: customer.phone || customer.email,
      otpLength: 6,
    });
  } catch (error) {
    console.error("OTP SEND ERROR:", error);
    return NextResponse.json(
      { message: "Failed to send OTP. Please try again." },
      { status: 500 }
    );
  }
}
