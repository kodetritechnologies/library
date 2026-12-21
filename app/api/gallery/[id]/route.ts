import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Gallery from "@/lib/db/models/Gallery";
import { getAdminSession } from "@/lib/auth";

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
    if (body.category !== undefined) update.category = String(body.category).trim();
    if (body.image !== undefined) update.image = String(body.image).trim();
    if (body.icon !== undefined) update.icon = String(body.icon).trim();
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);

    const updated = await Gallery.findOneAndUpdate(
      { _id: id, deletedAt: null },
      update,
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ message: "Item not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, data: updated, message: "Gallery updated" });
  } catch (error) {
    console.error("GALLERY PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update gallery item" },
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
    const deleted = await Gallery.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json({ message: "Item not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Gallery item deleted" });
  } catch (error) {
    console.error("GALLERY DELETE ERROR:", error);
    return NextResponse.json(
      { message: "Failed to delete gallery item" },
      { status: 500 }
    );
  }
}
