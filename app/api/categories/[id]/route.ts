import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/db/dbConnect";
import Category from "@/lib/db/models/Category";
import Gallery from "@/lib/db/models/Gallery";
import Expense from "@/lib/db/models/Expense";
import Testimonial from "@/lib/db/models/Testimonial";
import { slugify } from "@/lib/helpers/slugify";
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
      return NextResponse.json({ message: "Invalid category ID" }, { status: 400 });
    }
    const doc = await Category.findOne({ _id: id, deletedAt: null }).lean();
    if (!doc) return NextResponse.json({ message: "Category not found" }, { status: 404 });
    return NextResponse.json({ status: 200, data: { ...doc, isActive: doc.isActive !== false } });
  } catch (error) {
    console.error("CATEGORY GET ERROR:", error);
    return NextResponse.json({ message: "Failed to load category" }, { status: 500 });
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
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid category ID" }, { status: 400 });
    }

    const existing = await Category.findOne({ _id: id, deletedAt: null }).lean();
    if (!existing) {
      return NextResponse.json({ message: "Category not found" }, { status: 404 });
    }

    const body = await req.json();
    const update: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2 || name.length > 60) {
        return NextResponse.json(
          { message: "Category name must be between 2 and 60 characters." },
          { status: 400 }
        );
      }
      const slug = slugify(name);
      const dup = await Category.findOne({
        slug,
        type: existing.type,
        _id: { $ne: id },
        deletedAt: null,
      }).lean();
      if (dup) {
        return NextResponse.json(
          { message: `Category "${name}" already exists.` },
          { status: 409 }
        );
      }
      update.name = name;
      update.slug = slug;
    }

    if (body.description !== undefined) update.description = String(body.description).trim();
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);

    const updated = await Category.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: update },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ message: "Category not found" }, { status: 404 });
    }

    // Keep Gallery records synced when a gallery category is renamed
    if (existing.type === "gallery" && update.name && update.name !== existing.name) {
      await Gallery.updateMany(
        { category: existing.name, deletedAt: null },
        { $set: { category: update.name } }
      );
    }

    // Keep Expense records synced when an expense category is renamed
    if (existing.type === "expense" && update.name && update.name !== existing.name) {
      await Expense.updateMany(
        { category: existing.name, deletedAt: null },
        { $set: { category: update.name } }
      );
    }

    // Keep Review records synced when a review category is renamed
    if (existing.type === "review" && update.name && update.name !== existing.name) {
      await Testimonial.updateMany(
        { role: existing.name, deletedAt: null },
        { $set: { role: update.name } }
      );
    }

    return NextResponse.json({
      status: 200,
      data: { ...updated.toObject(), isActive: updated.isActive !== false },
      message: "Category updated successfully!",
    });
  } catch (error) {
    console.error("CATEGORY PATCH ERROR:", error);
    return NextResponse.json({ message: "Failed to update category" }, { status: 500 });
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
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid category ID" }, { status: 400 });
    }
    const deleted = await Category.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { new: true }
    );
    if (!deleted) {
      return NextResponse.json({ message: "Category not found" }, { status: 404 });
    }
    return NextResponse.json({ status: 200, message: "Category deleted!" });
  } catch (error) {
    console.error("CATEGORY DELETE ERROR:", error);
    return NextResponse.json({ message: "Failed to delete category" }, { status: 500 });
  }
}
