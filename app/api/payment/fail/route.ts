import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Booking from "@/lib/db/models/Booking";
import { getCustomerSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { dbBookingId, razorpayOrderId, reason } = body;

    if (!dbBookingId && !razorpayOrderId) {
      return NextResponse.json(
        { success: false, error: "Booking identifier is required" },
        { status: 400 }
      );
    }

    await dbConnect();
    const ownerFilter = {
      $or: [{ customerId: customer.id }, { customerEmail: customer.email }],
      paymentStatus: { $ne: "paid" as const },
    };
    const filter = dbBookingId
      ? { _id: dbBookingId, ...ownerFilter }
      : { razorpayOrderId, ...ownerFilter };

    const booking = await Booking.findOne(filter);
    if (booking) {
      const msg = String(reason || "Payment failed or declined")
        .replace(/[\r\n]+/g, " ")
        .trim()
        .slice(0, 200);
      booking.notes = booking.notes ? `${booking.notes} | ${msg}` : msg;
      await booking.save();
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to record payment failure";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
