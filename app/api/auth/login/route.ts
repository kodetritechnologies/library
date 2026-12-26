import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Admin from "@/lib/db/models/Admin";
import Customer from "@/lib/db/models/Customer";
import { generateToken } from "@/lib/jwt";
import { ADMIN_COOKIE, CUSTOMER_COOKIE } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipRl = checkRateLimit(`login:${ip}`, 15, 60_000);
    if (!ipRl.allowed) {
      return NextResponse.json(
        { message: "Too many login attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    await dbConnect();

    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const type = body.type === "admin" ? "admin" : "customer";

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required" },
        { status: 400 }
      );
    }

    const emailRl = checkRateLimit(`login:${type}:${email}`, 8, 60_000);
    if (!emailRl.allowed) {
      return NextResponse.json(
        { message: "Too many login attempts for this account. Please wait a minute." },
        { status: 429 }
      );
    }

    if (type === "admin") {
      let admin = await Admin.findOne({ email, deletedAt: null })
        .select("name email password role isActive")
        .lean();
      if (!admin) {
        await ensureSeeded();
        admin = await Admin.findOne({ email, deletedAt: null })
          .select("name email password role isActive")
          .lean();
      }
      if (!admin || admin.isActive === false) {
        return NextResponse.json(
          { message: "Invalid admin credentials" },
          { status: 401 }
        );
      }

      const isMatch = await bcrypt.compare(password, admin.password);
      if (!isMatch) {
        return NextResponse.json(
          { message: "Invalid admin credentials" },
          { status: 401 }
        );
      }

      const resolvedRole = admin.role === "staff" ? "staff" : "admin";

      const token = generateToken({
        id: String(admin._id),
        email: admin.email,
        name: admin.name,
        role: resolvedRole,
      });

      const res = NextResponse.json({
        message: "Admin login successful",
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

    const customer = await Customer.findOne({ email, deletedAt: null });
    if (!customer || customer.isActive === false) {
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    const isMatch = await bcrypt.compare(password, customer.password);
    if (!isMatch) {
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    const token = generateToken({
      id: String(customer._id),
      email: customer.email,
      name: customer.name,
      role: "customer",
    });

    const res = NextResponse.json({
      message: "Login successful",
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
    console.error("LOGIN ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
