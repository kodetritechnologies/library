import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Expense from "@/lib/db/models/Expense";
import { getSuperAdminSession } from "@/lib/auth";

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
    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title) {
        return NextResponse.json(
          { message: "Expense title is required" },
          { status: 400 }
        );
      }
      update.title = title;
    }
    if (body.category !== undefined) {
      update.category = String(body.category).trim() || "Other";
    }
    if (body.amount !== undefined) {
      const amount = Number(body.amount);
      if (Number.isNaN(amount) || amount <= 0) {
        return NextResponse.json(
          { message: "Amount must be greater than 0" },
          { status: 400 }
        );
      }
      update.amount = amount;
    }
    if (body.date !== undefined) update.date = String(body.date).trim();
    if (body.paymentMode !== undefined) update.paymentMode = body.paymentMode;
    if (body.note !== undefined) update.note = String(body.note).trim();

    const updated = await Expense.findOneAndUpdate(
      { _id: id, deletedAt: null },
      update,
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ message: "Expense not found" }, { status: 404 });
    }

    return NextResponse.json({
      status: 200,
      data: updated,
      message: "Expense updated",
    });
  } catch (error) {
    console.error("EXPENSE PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update expense" },
      { status: 500 }
    );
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
    const deleted = await Expense.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json({ message: "Expense not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Expense deleted" });
  } catch (error) {
    console.error("EXPENSE DELETE ERROR:", error);
    return NextResponse.json(
      { message: "Failed to delete expense" },
      { status: 500 }
    );
  }
}
