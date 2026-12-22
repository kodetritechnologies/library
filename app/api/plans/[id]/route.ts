import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/db/dbConnect";
import Plan from "@/lib/db/models/Plan";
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
      return NextResponse.json({ message: "Invalid plan ID" }, { status: 400 });
    }
    const plan = await Plan.findOne({ _id: id, deletedAt: null }).lean();
    if (!plan) return NextResponse.json({ message: "Plan not found" }, { status: 404 });
    return NextResponse.json({ status: 200, data: { ...plan, isActive: plan.isActive !== false } });
  } catch (error) {
    console.error("PLAN GET ERROR:", error);
    return NextResponse.json({ message: "Failed to load plan" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await context.params;
    const body = await req.json();

    const update: Record<string, unknown> = {};
    if (body.name !== undefined) update.name = String(body.name).trim();
    if (body.duration !== undefined) update.duration = String(body.duration).trim();
    if (body.price !== undefined) update.price = Number(body.price);
    if (body.billingPeriod !== undefined)
      update.billingPeriod = String(body.billingPeriod).trim();
    if (body.description !== undefined)
      update.description = String(body.description).trim();
    if (body.icon !== undefined) update.icon = String(body.icon).trim();
    if (body.isBestValue !== undefined) update.isBestValue = Boolean(body.isBestValue);
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);
    if (body.features !== undefined) {
      update.features = Array.isArray(body.features)
        ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
        : String(body.features)
            .split(",")
            .map((f) => f.trim())
            .filter(Boolean);
    }

    const updated = await Plan.findOneAndUpdate(
      { _id: id, deletedAt: null },
      update,
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ message: "Plan not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, data: updated, message: "Plan updated" });
  } catch (error) {
    console.error("PLAN PATCH ERROR:", error);
    return NextResponse.json({ message: "Failed to update plan" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await context.params;
    const deleted = await Plan.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json({ message: "Plan not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Plan deleted" });
  } catch (error) {
    console.error("PLAN DELETE ERROR:", error);
    return NextResponse.json({ message: "Failed to delete plan" }, { status: 500 });
  }
}
