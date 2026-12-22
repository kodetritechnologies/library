import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/db/dbConnect";
import Coupon from "@/lib/db/models/Coupon";
import { getSuperAdminSession } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid coupon ID" }, { status: 400 });
    }
    const coupon = await Coupon.findOne({ _id: id, deletedAt: null }).lean();
    if (!coupon) return NextResponse.json({ message: "Coupon not found" }, { status: 404 });
    return NextResponse.json({ status: 200, data: { ...coupon, isActive: coupon.isActive !== false } });
  } catch (error) {
    console.error("COUPON GET ERROR:", error);
    return NextResponse.json({ message: "Failed to load coupon" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const { id } = await context.params;
    const body = await req.json();
    const update: Record<string, unknown> = {};
    if (body.code !== undefined) update.code = String(body.code).trim().toUpperCase();
    if (body.discountType === "percent" || body.discountType === "flat") update.discountType = body.discountType;
    if (body.discountValue !== undefined) update.discountValue = Math.max(0, Number(body.discountValue) || 0);
    if (body.minAmount !== undefined) update.minAmount = Math.max(0, Number(body.minAmount) || 0);
    if (body.maxUses !== undefined) update.maxUses = Math.max(0, Number(body.maxUses) || 0);
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);
    if (body.validTill !== undefined) update.validTill = String(body.validTill).trim();
    const updated = await Coupon.findOneAndUpdate({ _id: id, deletedAt: null }, { $set: update }, { new: true });
    if (!updated) return NextResponse.json({ message: "Coupon not found" }, { status: 404 });
    return NextResponse.json({ status: 200, data: updated, message: "Coupon updated" });
  } catch (error) {
    console.error("COUPON PATCH ERROR:", error);
    return NextResponse.json({ message: "Failed to update coupon" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const { id } = await context.params;
    const deleted = await Coupon.findOneAndUpdate({ _id: id, deletedAt: null }, { deletedAt: new Date() }, { new: true });
    if (!deleted) return NextResponse.json({ message: "Coupon not found" }, { status: 404 });
    return NextResponse.json({ status: 200, message: "Coupon deleted" });
  } catch (error) {
    console.error("COUPON DELETE ERROR:", error);
    return NextResponse.json({ message: "Failed to delete coupon" }, { status: 500 });
  }
}
