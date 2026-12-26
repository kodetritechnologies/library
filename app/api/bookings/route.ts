import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Booking from "@/lib/db/models/Booking";
import Plan from "@/lib/db/models/Plan";
import Payment from "@/lib/db/models/Payment";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  computeEndDate,
  getTodayIso,
  shiftsConflict,
} from "@/lib/booking-utils";
import { makeReceiptNumber } from "@/lib/helpers/receipt-number";

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    const customer = admin ? null : await getCustomerSession();

    if (!admin && !customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const options = generateOptions(req);
    const search = req.nextUrl.searchParams.get("search");
    const status = req.nextUrl.searchParams.get("status");
    const expiry = req.nextUrl.searchParams.get("expiry");

    const query: Record<string, unknown> = { deletedAt: null };
    if (!admin && customer) {
      query.$or = [
        { customerId: customer.id },
        { customerEmail: customer.email },
      ];
    }
    if (status) {
      query.status = status;
    }

    if (expiry && admin) {
      const today = getTodayIso();
      const in3Days = computeEndDate(today, 4);
      if (expiry === "expired") {
        query.status = "confirmed";
        query.endDate = { $exists: true, $ne: "", $lt: today };
      } else if (expiry === "expiring_soon") {
        query.status = "confirmed";
        query.endDate = { $gte: today, $lte: in3Days };
      } else if (expiry === "active") {
        query.status = "confirmed";
        query.$or = [
          { endDate: { $gte: today } },
          { endDate: { $exists: false } },
          { endDate: "" },
        ];
      }
    }

    const searchConditions = generateSearchQuery(search, [
      "customerName",
      "customerEmail",
      "customerPhone",
      "planName",
      "shift",
      "seatNumber",
    ]);
    if (Object.keys(searchConditions).length > 0) {
      query.$and = [...((query.$and as unknown[]) || []), searchConditions];
    }

    const bookings = await Booking.paginate(query, options);
    return NextResponse.json({ status: 200, data: bookings });
  } catch (error) {
    console.error("BOOKINGS GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch bookings" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`booking:${ip}`, 12, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: "Too many booking attempts. Please wait a minute." },
        { status: 429 }
      );
    }
    await dbConnect();
    const admin = await getAdminSession();
    const customer = admin ? null : await getCustomerSession();
    if (!admin && !customer) {
      return NextResponse.json(
        { message: "Please sign in to submit a booking request." },
        { status: 401 }
      );
    }
    const body = await req.json();

    const customerName = admin
      ? String(body.customerName || "").trim()
      : String(customer?.name || body.customerName || "").trim();
    const customerEmail = admin
      ? String(body.customerEmail || "").trim().toLowerCase()
      : String(customer?.email || "").trim().toLowerCase();
    const customerPhone = String(body.customerPhone || "").trim();
    const planId = body.planId ? String(body.planId) : undefined;
    let planName = String(body.planName || "").trim();
    let planPrice = admin ? Number(body.planPrice) || 0 : 0;
    const shift = String(body.shift || "Morning (6 AM - 12 PM)").trim();
    const startDate = String(body.startDate || getTodayIso()).trim();
    const durationDays = Math.max(1, Number(body.durationDays) || 30);
    const endDate = String(
      body.endDate || computeEndDate(startDate, durationDays)
    ).trim();
    const notes = String(body.notes || "").trim();
    const seatId = body.seatId ? String(body.seatId).trim() : undefined;
    const seatNumber = body.seatNumber
      ? String(body.seatNumber).trim().toUpperCase()
      : undefined;

    if (planId) {
      const foundPlan = await Plan.findById(planId);
      if (foundPlan) {
        planName = foundPlan.name;
        planPrice = foundPlan.price;
      } else if (!admin) {
        return NextResponse.json(
          { message: "Selected plan not found" },
          { status: 400 }
        );
      }
    } else if (!admin && planName) {
      const foundByName = await Plan.findOne({
        name: planName,
        deletedAt: null,
      }).lean();
      if (!foundByName) {
        return NextResponse.json(
          { message: "Please select a valid membership plan" },
          { status: 400 }
        );
      }
      planName = foundByName.name;
      planPrice = foundByName.price;
    }

    if (!customerName || !customerEmail || !planName) {
      return NextResponse.json(
        { message: "Name, email, and plan are required" },
        { status: 400 }
      );
    }

    const discount = admin ? Math.max(0, Number(body.discount) || 0) : 0;
    const securityDeposit = admin
      ? Math.max(0, Number(body.securityDeposit) || 0)
      : 0;
    const payable = Math.max(0, planPrice - discount);
    const amountPaid = admin ? Math.max(0, Number(body.amountPaid) || 0) : 0;
    const paymentMode =
      body.paymentMode === "UPI" ||
      body.paymentMode === "Online" ||
      body.paymentMode === "Bank"
        ? body.paymentMode
        : "Cash";

    let paymentStatus: "pending" | "partial" | "paid" = "pending";
    if (amountPaid >= payable && payable > 0) {
      paymentStatus = "paid";
    } else if (amountPaid > 0) {
      paymentStatus = "partial";
    }

    const status: "new" | "confirmed" =
      admin && body.status === "confirmed" ? "confirmed" : "new";

    // Prevent double-booking on active seats for conflicting shifts
    if (seatNumber) {
      const today = getTodayIso();
      const existing = await Booking.find({
        deletedAt: null,
        status: "confirmed",
        seatNumber,
        $or: [
          { endDate: { $gte: today } },
          { endDate: { $exists: false } },
          { endDate: "" },
        ],
      })
        .select("shift customerName endDate")
        .lean();

      const conflict = existing.find((b) => shiftsConflict(b.shift, shift));
      if (conflict) {
        return NextResponse.json(
          {
            message: `Seat ${seatNumber} is already booked for "${conflict.shift}" shift.`,
          },
          { status: 409 }
        );
      }
    }

    const booking = await Booking.create({
      customerId: customer?.id,
      customerName,
      customerEmail,
      customerPhone,
      planId,
      seatId,
      seatNumber,
      planName,
      planPrice,
      shift,
      startDate,
      endDate,
      durationDays,
      discount,
      securityDeposit,
      amountPaid,
      paymentStatus,
      paymentMode,
      notes,
      status,
    });

    // Record initial payment entry for admin walk-in admissions
    if (admin && (amountPaid > 0 || securityDeposit > 0)) {
      await Payment.create({
        receiptNumber: makeReceiptNumber(),
        bookingId: String(booking._id),
        customerName,
        customerEmail,
        customerPhone,
        planName,
        seatNumber,
        amount: amountPaid,
        discount,
        securityDeposit,
        paymentMode,
        status: paymentStatus,
        paidAt: getTodayIso(),
        notes: notes || "Walk-in admission payment",
        collectedBy: admin.name,
      });
    }

    return NextResponse.json(
      {
        status: 201,
        data: booking,
        message:
          status === "confirmed"
            ? "Walk-in booking confirmed successfully"
            : "Booking request submitted successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("BOOKINGS POST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to create booking" },
      { status: 500 }
    );
  }
}
