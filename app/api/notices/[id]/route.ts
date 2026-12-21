import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/db/dbConnect";
import Notice from "@/lib/db/models/Notice";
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
      return NextResponse.json({ message: "Invalid notice ID" }, { status: 400 });
    }
    const notice = await Notice.findOne({ _id: id, deletedAt: null }).lean();
    if (!notice) return NextResponse.json({ message: "Notice not found" }, { status: 404 });
    return NextResponse.json({ status: 200, data: { ...notice, isActive: notice.isActive !== false } });
  } catch (error) {
    console.error("NOTICE GET ERROR:", error);
    return NextResponse.json({ message: "Failed to load notice" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const { id } = await context.params;
    const body = await req.json();
    const update: Record<string, unknown> = {};
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);
    if (body.priority !== undefined) update.priority = body.priority;
    if (body.title !== undefined) update.title = String(body.title).trim();
    if (body.message !== undefined) update.message = String(body.message).trim();
    const updated = await Notice.findOneAndUpdate({ _id: id, deletedAt: null }, update, { new: true });
    if (!updated) return NextResponse.json({ message: "Notice not found" }, { status: 404 });
    return NextResponse.json({ status: 200, data: updated, message: "Notice updated" });
  } catch (error) {
    console.error("NOTICE PATCH ERROR:", error);
    return NextResponse.json({ message: "Failed to update notice" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const { id } = await context.params;
    const deleted = await Notice.findOneAndUpdate({ _id: id, deletedAt: null }, { deletedAt: new Date() }, { new: true });
    if (!deleted) return NextResponse.json({ message: "Notice not found" }, { status: 404 });
    return NextResponse.json({ status: 200, message: "Notice deleted" });
  } catch (error) {
    console.error("NOTICE DELETE ERROR:", error);
    return NextResponse.json({ message: "Failed to delete notice" }, { status: 500 });
  }
}
