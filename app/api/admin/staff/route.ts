import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import mongoose from "mongoose";
import dbConnect from "@/lib/db/dbConnect";
import Admin from "@/lib/db/models/Admin";
import { getSuperAdminSession } from "@/lib/auth";
import { paginateModel, parsePaginationParams } from "@/lib/helpers/paginate";
import { firstError, validateStaffAccount } from "@/lib/settings-validation";

export async function GET(req: Request) {
  const admin = await getSuperAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden: Admin only" }, { status: 403 });
  }
  await dbConnect();
  const { page, limit } = parsePaginationParams(req, { defaultLimit: 10, maxLimit: 50 });
  const filter = { deletedAt: null };

  const [result, activeTotal] = await Promise.all([
    paginateModel(Admin, filter, {
      page,
      limit,
      select: "name email role isActive createdAt",
      sort: { createdAt: -1 },
    }),
    Admin.countDocuments({ deletedAt: null, isActive: { $ne: false } }),
  ]);

  return NextResponse.json({
    status: 200,
    data: (result.data as Record<string, unknown>[]).map((row) => ({
      ...row,
      isActive: row.isActive !== false,
    })),
    pagination: result.pagination,
    activeTotal,
  });
}

export async function POST(req: Request) {
  const admin = await getSuperAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden: Admin only" }, { status: 403 });
  }
  await dbConnect();
  const body = await req.json();
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const role = body.role === "admin" ? "admin" : "staff";

  const errors = validateStaffAccount({ name, email, role });
  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { message: firstError(errors), errors },
      { status: 400 }
    );
  }

  const exists = await Admin.findOne({ email, deletedAt: null }).lean();
  if (exists) {
    return NextResponse.json(
      { message: "An account with this email already exists." },
      { status: 409 }
    );
  }

  // OTP-only accounts: store a random non-guessable secret to satisfy schema constraint.
  const randomSecret = crypto.randomBytes(24).toString("hex");
  const hashedPassword = await bcrypt.hash(randomSecret, 10);
  const created = await Admin.create({
    name,
    email,
    password: hashedPassword,
    role,
    isActive: true,
  });

  return NextResponse.json(
    {
      status: 201,
      message: `${role === "staff" ? "Staff" : "Admin"} account created!`,
      data: {
        _id: created._id,
        name: created.name,
        email: created.email,
        role: created.role,
        isActive: created.isActive,
      },
    },
    { status: 201 }
  );
}

export async function PATCH(req: Request) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Forbidden: Admin only" }, { status: 403 });
    }
    await dbConnect();
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Valid account ID required" }, { status: 400 });
    }
    if (id === admin.id && body.isActive === false) {
      return NextResponse.json(
        { message: "You cannot deactivate your own admin account." },
        { status: 400 }
      );
    }

    const updateSet: Record<string, unknown> = {};
    if (typeof body.isActive === "boolean") updateSet.isActive = body.isActive;
    if (body.role === "admin" || body.role === "staff") updateSet.role = body.role;

    const objectId = new mongoose.Types.ObjectId(id);
    const updateResult = await Admin.collection.updateOne(
      { _id: objectId, deletedAt: null },
      { $set: updateSet }
    );

    if (updateResult.matchedCount === 0) {
      return NextResponse.json({ message: "Account not found" }, { status: 404 });
    }

    const updated = await Admin.collection.findOne(
      { _id: objectId },
      { projection: { name: 1, email: 1, role: 1, isActive: 1 } }
    );

    if (!updated) {
      return NextResponse.json({ message: "Account not found" }, { status: 404 });
    }

    return NextResponse.json({
      status: 200,
      data: {
        _id: String(updated._id),
        name: updated.name,
        email: updated.email,
        role: updated.role,
        isActive: updated.isActive !== false,
      },
      message: updated.isActive !== false ? "Account activated!" : "Account deactivated!",
    });
  } catch (error) {
    console.error("STAFF PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update account status." },
      { status: 500 }
    );
  }
}
