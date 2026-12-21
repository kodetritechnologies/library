import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Seat from "@/lib/db/models/Seat";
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
    if (body.seatNumber !== undefined)
      update.seatNumber = String(body.seatNumber).trim().toUpperCase();
    if (body.room !== undefined) update.room = String(body.room).trim();
    if (body.type !== undefined)
      update.type = body.type === "Premium" ? "Premium" : "Regular";
    if (body.features !== undefined) {
      update.features = Array.isArray(body.features)
        ? body.features.map((f: unknown) => String(f || "").trim()).filter(Boolean)
        : String(body.features || "")
            .split(",")
            .map((f) => f.trim())
            .filter(Boolean);
    }
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);

    const updated = await Seat.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: update },
      { new: true, strict: false }
    );

    if (!updated) {
      return NextResponse.json({ message: "Seat not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, data: updated, message: "Seat updated" });
  } catch (error) {
    console.error("SEAT PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update seat" },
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
    const deleted = await Seat.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json({ message: "Seat not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Seat deleted" });
  } catch (error) {
    console.error("SEAT DELETE ERROR:", error);
    return NextResponse.json(
      { message: "Failed to delete seat" },
      { status: 500 }
    );
  }
}
