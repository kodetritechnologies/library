import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/db/dbConnect";
import Facility from "@/lib/db/models/Facility";
import { getAdminSession } from "@/lib/auth";
import { firstError, validateFacilityItem } from "@/lib/settings-validation";

export async function GET(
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
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid facility ID" }, { status: 400 });
    }

    const facility = await Facility.findOne({ _id: id, deletedAt: null }).lean();
    if (!facility) {
      return NextResponse.json({ message: "Facility not found" }, { status: 404 });
    }

    return NextResponse.json({
      status: 200,
      data: {
        ...facility,
        isActive: facility.isActive !== false,
      },
    });
  } catch (error) {
    console.error("FACILITY GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to load facility" },
      { status: 500 }
    );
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
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid facility ID" }, { status: 400 });
    }
    const body = await req.json();

    const update: Record<string, unknown> = {};
    if (body.name !== undefined || body.description !== undefined) {
      const existing = await Facility.findOne({ _id: id, deletedAt: null }).lean();
      if (!existing) {
        return NextResponse.json({ message: "Facility not found" }, { status: 404 });
      }
      const errors = validateFacilityItem({
        name: body.name ?? existing.name,
        description: body.description ?? existing.description,
        icon: body.icon ?? existing.icon,
      });
      if (Object.keys(errors).length > 0) {
        return NextResponse.json(
          { message: firstError(errors), errors },
          { status: 400 }
        );
      }
    }

    if (body.name !== undefined) update.name = String(body.name).trim();
    if (body.description !== undefined)
      update.description = String(body.description).trim();
    if (body.icon !== undefined) update.icon = String(body.icon).trim();
    if (body.image !== undefined) update.image = String(body.image).trim();
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);

    const updated = await Facility.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: update },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ message: "Facility not found" }, { status: 404 });
    }

    return NextResponse.json({
      status: 200,
      data: { ...updated.toObject(), isActive: updated.isActive !== false },
      message: "Facility updated successfully!",
    });
  } catch (error) {
    console.error("FACILITY PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update facility" },
      { status: 500 }
    );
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
    const deleted = await Facility.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json({ message: "Facility not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Facility deleted" });
  } catch (error) {
    console.error("FACILITY DELETE ERROR:", error);
    return NextResponse.json(
      { message: "Failed to delete facility" },
      { status: 500 }
    );
  }
}
