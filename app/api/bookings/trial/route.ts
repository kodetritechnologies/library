import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Booking from "@/lib/db/models/Booking";
import { getCustomerSession } from "@/lib/auth";
import { computeEndDate, getTodayIso } from "@/lib/booking-utils";

export async function POST(req: Request) {
  try {
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json(
        { message: "Please sign in to book your free trial." },
        { status: 401 }
      );
    }

    await dbConnect();
    const existingTrial = await Booking.findOne({
      deletedAt: null,
      $or: [{ customerId: customer.id }, { customerEmail: customer.email }],
      planName: "Free 1-Day Trial",
    }).lean();

    if (existingTrial) {
      return NextResponse.json(
        { message: "You have already used your Free 1-Day Trial." },
        { status: 409 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const startDate = String(body.startDate || getTodayIso()).trim();
    const shift = String(body.shift || "Morning (6 AM - 12 PM)").trim();
    const endDate = computeEndDate(startDate, 1);

    const trial = await Booking.create({
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: String(body.phone || "").trim(),
      planName: "Free 1-Day Trial",
      planPrice: 0,
      discount: 0,
      amountPaid: 0,
      shift,
      startDate,
      endDate,
      durationDays: 1,
      status: "new",
      paymentStatus: "paid",
      paymentMode: "Cash",
      notes: "Free 1-Day Trial Booking",
    });

    return NextResponse.json(
      {
        status: 201,
        message: "Free 1-Day Trial booked! Visit reception to get your seat.",
        data: trial,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("TRIAL BOOKING ERROR:", error);
    return NextResponse.json(
      { message: "Failed to book free trial." },
      { status: 500 }
    );
  }
}
