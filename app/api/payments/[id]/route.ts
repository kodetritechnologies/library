import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Payment from "@/lib/db/models/Payment";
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
    if (body.paymentMode !== undefined) update.paymentMode = body.paymentMode;
    if (body.notes !== undefined) update.notes = String(body.notes).trim();

    const updated = await Payment.findOneAndUpdate(
      { _id: id, deletedAt: null },
      update,
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ message: "Payment not found" }, { status: 404 });
    }

    return NextResponse.json({
      status: 200,
      data: updated,
      message: "Payment updated",
    });
  } catch (error) {
    console.error("PAYMENT PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update payment" },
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
    const deleted = await Payment.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json({ message: "Payment not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Payment deleted" });
  } catch (error) {
    console.error("PAYMENT DELETE ERROR:", error);
    return NextResponse.json(
      { message: "Failed to delete payment" },
      { status: 500 }
    );
  }
}
