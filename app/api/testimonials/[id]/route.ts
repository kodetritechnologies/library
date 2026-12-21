import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/db/dbConnect";
import Testimonial from "@/lib/db/models/Testimonial";
import { getAdminSession } from "@/lib/auth";
import { firstError, validateReviewItem } from "@/lib/settings-validation";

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
      return NextResponse.json({ message: "Invalid review ID" }, { status: 400 });
    }

    const review = await Testimonial.findOne({ _id: id, deletedAt: null }).lean();
    if (!review) {
      return NextResponse.json({ message: "Review not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, data: review });
  } catch (error) {
    console.error("TESTIMONIAL GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to load review" },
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
      return NextResponse.json({ message: "Invalid review ID" }, { status: 400 });
    }
    const body = await req.json();

    if (
      body.name !== undefined ||
      body.role !== undefined ||
      body.message !== undefined ||
      body.rating !== undefined
    ) {
      const existing = await Testimonial.findOne({ _id: id, deletedAt: null }).lean();
      if (!existing) {
        return NextResponse.json({ message: "Review not found" }, { status: 404 });
      }
      const errs = validateReviewItem({
        name: body.name ?? existing.name,
        role: body.role ?? existing.role,
        rating: body.rating ?? existing.rating,
        message: body.message ?? existing.message,
      });
      if (Object.keys(errs).length > 0) {
        return NextResponse.json(
          { message: firstError(errs), errors: errs },
          { status: 400 }
        );
      }
    }

    const update: Record<string, unknown> = {};
    if (body.name !== undefined) update.name = String(body.name).trim();
    if (body.role !== undefined) update.role = String(body.role).trim();
    if (body.image !== undefined) update.image = String(body.image).trim();
    if (body.message !== undefined) update.message = String(body.message).trim();
    if (body.rating !== undefined)
      update.rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
    if (body.status !== undefined) update.status = body.status;
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);

    const updated = await Testimonial.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: update },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ message: "Review not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, data: updated, message: "Review updated successfully!" });
  } catch (error) {
    console.error("TESTIMONIAL PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update review" },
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
    const deleted = await Testimonial.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json({ message: "Review not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Review deleted" });
  } catch (error) {
    console.error("TESTIMONIAL DELETE ERROR:", error);
    return NextResponse.json(
      { message: "Failed to delete review" },
      { status: 500 }
    );
  }
}
