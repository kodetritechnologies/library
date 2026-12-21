import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/db/dbConnect";
import Shift from "@/lib/db/models/Shift";
import { getAdminSession } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid shift ID" }, { status: 400 });
    }
    const shift = await Shift.findOne({ _id: id, deletedAt: null }).lean();
    if (!shift) return NextResponse.json({ message: "Shift not found" }, { status: 404 });
    return NextResponse.json({ status: 200, data: { ...shift, isActive: shift.isActive !== false } });
  } catch (error) {
    console.error("SHIFT GET ERROR:", error);
    return NextResponse.json({ message: "Failed to load shift" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const { id } = await context.params;
    const body = await req.json();
    const update: Record<string, unknown> = {};
    if (body.name !== undefined) update.name = String(body.name).trim();
    if (body.startTime !== undefined) update.startTime = String(body.startTime).trim();
    if (body.endTime !== undefined) update.endTime = String(body.endTime).trim();
    if (body.priceMultiplier !== undefined) update.priceMultiplier = Math.max(0, Number(body.priceMultiplier) || 1);
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);

    const updated = await Shift.findOneAndUpdate({ _id: id, deletedAt: null }, update, { new: true });
    if (!updated) {
      return NextResponse.json({ message: "Shift not found" }, { status: 404 });
    }
    return NextResponse.json({ status: 200, data: updated, message: "Shift updated" });
  } catch (error) {
    console.error("SHIFT PATCH ERROR:", error);
    return NextResponse.json({ message: "Failed to update shift" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const { id } = await context.params;
    const deleted = await Shift.findOneAndUpdate({ _id: id, deletedAt: null }, { deletedAt: new Date() }, { new: true });
    if (!deleted) {
      return NextResponse.json({ message: "Shift not found" }, { status: 404 });
    }
    return NextResponse.json({ status: 200, message: "Shift deleted" });
  } catch (error) {
    console.error("SHIFT DELETE ERROR:", error);
    return NextResponse.json({ message: "Failed to delete shift" }, { status: 500 });
  }
}
