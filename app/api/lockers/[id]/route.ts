import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Locker from "@/lib/db/models/Locker";
import Customer from "@/lib/db/models/Customer";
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

    const current = await Locker.findOne({ _id: id, deletedAt: null }).lean();
    if (!current) {
      return NextResponse.json({ message: "Locker not found" }, { status: 404 });
    }

    const nextName =
      body.assignedToName !== undefined
        ? String(body.assignedToName).trim()
        : String(current.assignedToName || "");
    const nextEmail =
      body.assignedToEmail !== undefined
        ? String(body.assignedToEmail).trim().toLowerCase()
        : String(current.assignedToEmail || "").toLowerCase();
    const nextStatus =
      body.status !== undefined ? String(body.status) : String(current.status);
    const nextDeposit =
      body.depositAmount !== undefined
        ? Number(body.depositAmount)
        : Number(current.depositAmount || 0);
    const nextDepositStatus =
      body.depositStatus !== undefined
        ? String(body.depositStatus)
        : String(current.depositStatus || "none");

    if (!["available", "occupied", "maintenance"].includes(nextStatus)) {
      return NextResponse.json({ message: "Invalid locker status." }, { status: 400 });
    }
    if (!["none", "paid", "refunded"].includes(nextDepositStatus)) {
      return NextResponse.json({ message: "Invalid deposit status." }, { status: 400 });
    }
    if (Number.isNaN(nextDeposit) || nextDeposit < 0 || nextDeposit > 50000) {
      return NextResponse.json(
        { message: "Deposit must be between ₹0 and ₹50,000." },
        { status: 400 }
      );
    }
    if (nextDepositStatus === "paid" && nextDeposit <= 0) {
      return NextResponse.json(
        { message: "Deposit amount must be greater than ₹0 when marked Paid." },
        { status: 400 }
      );
    }
    if (nextEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      return NextResponse.json({ message: "Enter a valid email address." }, { status: 400 });
    }
    if (nextEmail && nextStatus === "occupied") {
      const studentAccount = await Customer.findOne({
        email: nextEmail,
        deletedAt: null,
      })
        .select("_id name email")
        .lean();
      if (!studentAccount) {
        return NextResponse.json(
          { message: "No registered student account found with this email." },
          { status: 400 }
        );
      }
    }
    if (nextStatus === "occupied" && nextName.length < 2) {
      return NextResponse.json(
        { message: "Student name is required for an occupied locker." },
        { status: 400 }
      );
    }
    if (nextStatus === "occupied" && nextEmail) {
      const dupStudent = await Locker.findOne({
        _id: { $ne: id },
        deletedAt: null,
        status: "occupied",
        assignedToEmail: nextEmail,
      }).lean();
      if (dupStudent) {
        return NextResponse.json(
          { message: `This student already holds locker ${dupStudent.lockerNumber}.` },
          { status: 409 }
        );
      }
    }

    const update: Record<string, unknown> = {};
    if (body.assignedToName !== undefined) update.assignedToName = nextName;
    if (body.assignedToEmail !== undefined) update.assignedToEmail = nextEmail;
    if (body.depositAmount !== undefined) update.depositAmount = Math.max(0, nextDeposit);
    if (body.depositStatus !== undefined) update.depositStatus = nextDepositStatus;
    if (body.status !== undefined) update.status = nextStatus;
    if (body.notes !== undefined) update.notes = String(body.notes).trim();

    const updated = await Locker.findOneAndUpdate({ _id: id, deletedAt: null }, update, { new: true });
    if (!updated) {
      return NextResponse.json({ message: "Locker not found" }, { status: 404 });
    }
    return NextResponse.json({ status: 200, data: updated, message: "Locker updated" });
  } catch (error) {
    console.error("LOCKER PATCH ERROR:", error);
    return NextResponse.json({ message: "Failed to update locker" }, { status: 500 });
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
    const deleted = await Locker.findOneAndUpdate({ _id: id, deletedAt: null }, { deletedAt: new Date() }, { new: true });
    if (!deleted) {
      return NextResponse.json({ message: "Locker not found" }, { status: 404 });
    }
    return NextResponse.json({ status: 200, message: "Locker deleted" });
  } catch (error) {
    console.error("LOCKER DELETE ERROR:", error);
    return NextResponse.json({ message: "Failed to delete locker" }, { status: 500 });
  }
}
