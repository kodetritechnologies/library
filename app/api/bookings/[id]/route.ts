import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Booking from "@/lib/db/models/Booking";
import Payment from "@/lib/db/models/Payment";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import {
  computeEndDate,
  getTodayIso,
  shiftsConflict,
} from "@/lib/booking-utils";
import { makeReceiptNumber } from "@/lib/helpers/receipt-number";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    const customer = admin ? null : await getCustomerSession();
    if (!admin && !customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await context.params;
    const body = await req.json();

    const filter: Record<string, unknown> = { _id: id, deletedAt: null };
    if (!admin && customer) {
      filter.$or = [
        { customerId: customer.id },
        { customerEmail: customer.email },
      ];
    }

    const existing = await Booking.findOne(filter);
    if (!existing) {
      return NextResponse.json({ message: "Booking not found" }, { status: 404 });
    }

    // Customers may only cancel their own pending ("new") booking
    if (!admin && customer) {
      if (existing.status !== "new") {
        return NextResponse.json(
          { message: "Confirmed or cancelled bookings cannot be modified. Please contact support." },
          { status: 403 }
        );
      }
      if (body.status && body.status !== "cancelled") {
        return NextResponse.json({ message: "Forbidden" }, { status: 403 });
      }
      existing.status = "cancelled";
      await existing.save();
      return NextResponse.json({
        status: 200,
        data: existing,
        message: "Booking cancelled",
      });
    }

    // Admin actions: Renew membership by N days
    if (body.action === "renew" && admin) {
      const extendDays = Math.max(1, Number(body.durationDays) || existing.durationDays || 30);
      const today = getTodayIso();

      // Prevent renewal if another active booking already holds this seat & conflicting shift
      if (existing.seatNumber) {
        const others = await Booking.find({
          _id: { $ne: existing._id },
          deletedAt: null,
          status: "confirmed",
          seatNumber: existing.seatNumber,
          $or: [
            { endDate: { $gte: today } },
            { endDate: { $exists: false } },
            { endDate: "" },
          ],
        })
          .select("shift customerName")
          .lean();

        const conflict = others.find((b) => shiftsConflict(b.shift, existing.shift));
        if (conflict) {
          return NextResponse.json(
            {
              message: `Cannot renew: Seat ${existing.seatNumber} is currently allotted to ${conflict.customerName} in "${conflict.shift}" shift.`,
            },
            { status: 409 }
          );
        }
      }

      const baseStart =
        existing.endDate && existing.endDate >= today
          ? computeEndDate(existing.endDate, 2) // day after current endDate
          : today;
      const newEndDate = computeEndDate(baseStart, extendDays);
      const feeAmount =
        body.amountPaid !== undefined
          ? Math.max(0, Number(body.amountPaid))
          : existing.planPrice;
      const paymentMode =
        body.paymentMode === "UPI" ||
        body.paymentMode === "Online" ||
        body.paymentMode === "Bank"
          ? body.paymentMode
          : "Cash";

      existing.endDate = newEndDate;
      existing.durationDays = extendDays;
      existing.status = "confirmed";
      existing.renewalCount = (existing.renewalCount || 0) + 1;
      existing.amountPaid = (existing.amountPaid || 0) + feeAmount;
      existing.paymentMode = paymentMode;
      existing.paymentStatus = feeAmount >= Math.max(0, existing.planPrice - (existing.discount || 0)) ? "paid" : feeAmount > 0 ? "partial" : "pending";
      await existing.save();

      if (feeAmount > 0) {
        await Payment.create({
          receiptNumber: makeReceiptNumber(),
          bookingId: String(existing._id),
          customerId: existing.customerId,
          customerName: existing.customerName,
          customerEmail: existing.customerEmail,
          customerPhone: existing.customerPhone,
          planName: existing.planName,
          seatNumber: existing.seatNumber,
          amount: feeAmount,
          discount: 0,
          securityDeposit: 0,
          paymentMode,
          status: existing.paymentStatus,
          paidAt: today,
          notes: `Membership renewal (+${extendDays} days until ${newEndDate})`,
          collectedBy: admin!.name,
        });
      }

      return NextResponse.json({
        status: 200,
        data: existing,
        message: `Renewed until ${newEndDate}`,
      });
    }

    const nextStatus =
      body.status !== undefined ? body.status : existing.status;
    const nextSeatNumber =
      body.seatNumber !== undefined
        ? String(body.seatNumber).trim().toUpperCase()
        : existing.seatNumber;
    const nextShift =
      body.shift !== undefined ? String(body.shift).trim() : existing.shift;

    // Double-booking conflict check when confirming or moving seat/shift
    if (nextStatus === "confirmed" && nextSeatNumber) {
      const today = getTodayIso();
      const others = await Booking.find({
        _id: { $ne: existing._id },
        deletedAt: null,
        status: "confirmed",
        seatNumber: nextSeatNumber,
        $or: [
          { endDate: { $gte: today } },
          { endDate: { $exists: false } },
          { endDate: "" },
        ],
      })
        .select("shift customerName")
        .lean();

      const conflict = others.find((b) => shiftsConflict(b.shift, nextShift));
      if (conflict) {
        return NextResponse.json(
          {
            message: `Seat ${nextSeatNumber} is already allotted to ${conflict.customerName} in "${conflict.shift}" shift.`,
          },
          { status: 409 }
        );
      }
    }

    if (body.status !== undefined) existing.status = body.status;
    if (body.shift !== undefined) existing.shift = nextShift;
    if (body.notes !== undefined) existing.notes = String(body.notes).trim();
    if (body.seatId !== undefined) existing.seatId = String(body.seatId).trim();
    if (body.seatNumber !== undefined) existing.seatNumber = nextSeatNumber;
    if (body.customerName !== undefined)
      existing.customerName = String(body.customerName).trim();
    if (body.customerPhone !== undefined)
      existing.customerPhone = String(body.customerPhone).trim();
    if (body.planName !== undefined)
      existing.planName = String(body.planName).trim();
    if (body.planPrice !== undefined)
      existing.planPrice = Math.max(0, Number(body.planPrice) || 0);
    if (body.startDate !== undefined)
      existing.startDate = String(body.startDate).trim();
    if (body.durationDays !== undefined)
      existing.durationDays = Math.max(1, Number(body.durationDays) || 30);
    if (body.endDate !== undefined) {
      existing.endDate = String(body.endDate).trim();
    } else if (!existing.endDate) {
      existing.endDate = computeEndDate(
        existing.startDate,
        existing.durationDays || 30
      );
    }
    if (body.discount !== undefined)
      existing.discount = Math.max(0, Number(body.discount) || 0);
    if (body.securityDeposit !== undefined)
      existing.securityDeposit = Math.max(0, Number(body.securityDeposit) || 0);
    if (body.amountPaid !== undefined)
      existing.amountPaid = Math.max(0, Number(body.amountPaid) || 0);
    if (body.paymentMode !== undefined) existing.paymentMode = body.paymentMode;
    if (body.paymentStatus !== undefined) {
      existing.paymentStatus = body.paymentStatus;
    } else {
      const payable = Math.max(0, existing.planPrice - (existing.discount || 0));
      if (existing.amountPaid >= payable && payable > 0) {
        existing.paymentStatus = "paid";
      } else if (existing.amountPaid > 0) {
        existing.paymentStatus = "partial";
      } else {
        existing.paymentStatus = "pending";
      }
    }

    await existing.save();

    return NextResponse.json({
      status: 200,
      data: existing,
      message: "Booking updated",
    });
  } catch (error) {
    console.error("BOOKING PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update booking" },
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
    const deleted = await Booking.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json({ message: "Booking not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Booking deleted" });
  } catch (error) {
    console.error("BOOKING DELETE ERROR:", error);
    return NextResponse.json(
      { message: "Failed to delete booking" },
      { status: 500 }
    );
  }
}
