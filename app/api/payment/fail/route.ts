import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Booking from "@/lib/db/models/Booking";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { dbBookingId, razorpayOrderId, reason } = body;

    if (!dbBookingId && !razorpayOrderId) {
      return NextResponse.json(
        { success: false, error: "Booking identifier is required" },
        { status: 400 }
      );
    }

    await dbConnect();
    const filter = dbBookingId
      ? { _id: dbBookingId, paymentStatus: { $ne: "paid" as const } }
      : { razorpayOrderId, paymentStatus: { $ne: "paid" as const } };

    const booking = await Booking.findOne(filter);
    if (booking) {
      const msg = String(reason || "Payment failed or declined");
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
