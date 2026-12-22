import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/db/dbConnect";
import Customer from "@/lib/db/models/Customer";
import { generateToken } from "@/lib/jwt";
import { CUSTOMER_COOKIE } from "@/lib/auth";
import { findValidReferrer } from "@/lib/helpers/referral";

export async function POST(req: Request) {
  try {
    await dbConnect();

    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");

    if (!name || !email || !password) {
      return NextResponse.json(
        { message: "Name, email, and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const existing = await Customer.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { message: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const refInput = String(body.referralCode || "").trim().toUpperCase();
    const referrer = refInput
      ? await findValidReferrer(refInput, undefined, email)
      : null;

    const customer = await Customer.create({
      name,
      email,
      phone,
      password: hashedPassword,
      referredBy: referrer?.referralCode || "",
      isActive: true,
    });

    const token = generateToken({
      id: String(customer._id),
      email: customer.email,
      name: customer.name,
      role: "customer",
    });

    const res = NextResponse.json(
      {
        message: "Account created successfully",
        user: {
          id: String(customer._id),
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          role: "customer",
        },
      },
      { status: 201 }
    );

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
    console.error("REGISTER ERROR:", error);
    return NextResponse.json(
      { message: "Registration failed" },
      { status: 500 }
    );
  }
}
