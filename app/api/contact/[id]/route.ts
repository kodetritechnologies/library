import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Contact from "@/lib/db/models/Contact";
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
    if (body.status !== undefined) update.status = body.status;

    const updated = await Contact.findOneAndUpdate(
      { _id: id, deletedAt: null },
      update,
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ message: "Enquiry not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, data: updated, message: "Enquiry updated" });
  } catch (error) {
    console.error("CONTACT PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update enquiry" },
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
    const deleted = await Contact.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json({ message: "Enquiry not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Enquiry deleted" });
  } catch (error) {
    console.error("CONTACT DELETE ERROR:", error);
    return NextResponse.json(
      { message: "Failed to delete enquiry" },
      { status: 500 }
    );
  }
}
