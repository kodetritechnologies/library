import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Payment from "@/lib/db/models/Payment";
import Booking from "@/lib/db/models/Booking";
import Seat from "@/lib/db/models/Seat";
import Setting from "@/lib/db/models/Setting";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getAdminSession } from "@/lib/auth";
import { getTodayIso } from "@/lib/booking-utils";

function parseSettingMap(items: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of items) {
    const idx = row.indexOf("=");
    if (idx > 0) {
      out[row.slice(0, idx)] = row.slice(idx + 1);
    }
  }
  return out;
}

function makeReceiptNumber(): string {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `AAI-${ymd}-${rand}`;
}

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const options = generateOptions(req);
    const search = req.nextUrl.searchParams.get("search");
    const status = req.nextUrl.searchParams.get("status");

    const query: Record<string, unknown> = { deletedAt: null };
    if (status) query.status = status;

    const searchConditions = generateSearchQuery(search, [
      "receiptNumber",
      "customerName",
      "customerEmail",
      "customerPhone",
      "planName",
      "seatNumber",
      "paymentMode",
      "transactionRef",
    ]);
    if (Object.keys(searchConditions).length > 0) {
      query.$and = [searchConditions];
    }

    const [payments, settingDoc] = await Promise.all([
      Payment.paginate(query, options),
      Setting.findOne({ slug: "library_info" }).lean(),
    ]);
    const info = parseSettingMap(settingDoc?.items || []);
    return NextResponse.json({
      status: 200,
      data: {
        ...payments,
        library: {
          libraryName: info.libraryName || "Apna Abhyas Indore",
          address: info.address || "Bhawarkua, Indore (M.P.)",
          phone: info.phone || "+91 731 123 4567",
          email: info.email || "info@apnaabhyasindore.com",
        },
      },
    });
  } catch (error) {
    console.error("PAYMENTS GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch payments" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();

    const customerName = String(body.customerName || "").trim();
    const amount = Math.max(0, Number(body.amount) || 0);
    const discount = Math.max(0, Number(body.discount) || 0);
    const securityDeposit = Math.max(0, Number(body.securityDeposit) || 0);
    const paymentMode =
      body.paymentMode === "UPI" ||
      body.paymentMode === "Online" ||
      body.paymentMode === "Bank"
        ? body.paymentMode
        : "Cash";
    const status =
      body.status === "partial" ||
      body.status === "pending" ||
      body.status === "refunded"
        ? body.status
        : "paid";

    if (!customerName) {
      return NextResponse.json(
        { message: "Customer name is required" },
        { status: 400 }
      );
    }

    const normalizedSeat = body.seatNumber
      ? String(body.seatNumber).trim().toUpperCase()
      : "";
    if (normalizedSeat) {
      const seatExists = await Seat.findOne({
        seatNumber: normalizedSeat,
        deletedAt: null,
      })
        .select("_id")
        .lean();
      if (!seatExists) {
        return NextResponse.json(
          { message: `Seat "${normalizedSeat}" does not exist. Please select a valid seat.` },
          { status: 400 }
        );
      }
    }

    const payment = await Payment.create({
      receiptNumber: String(body.receiptNumber || makeReceiptNumber()).trim(),
      bookingId: body.bookingId ? String(body.bookingId).trim() : undefined,
      customerId: body.customerId ? String(body.customerId).trim() : undefined,
      customerName,
      customerEmail: body.customerEmail
        ? String(body.customerEmail).trim().toLowerCase()
        : undefined,
      customerPhone: body.customerPhone
        ? String(body.customerPhone).trim()
        : undefined,
      planName: body.planName ? String(body.planName).trim() : undefined,
      seatNumber: normalizedSeat || undefined,
      amount,
      discount,
      securityDeposit,
      paymentMode,
      transactionRef: body.transactionRef
        ? String(body.transactionRef).trim()
        : undefined,
      status,
      paidAt: String(body.paidAt || getTodayIso()).trim(),
      notes: body.notes ? String(body.notes).trim() : undefined,
      collectedBy: admin.name,
    });

    if (body.bookingId) {
      const booking = await Booking.findById(body.bookingId);
      if (booking) {
        booking.amountPaid = (booking.amountPaid || 0) + amount;
        booking.paymentMode = paymentMode;
        const payable = Math.max(0, booking.planPrice - (booking.discount || 0));
        booking.paymentStatus =
          booking.amountPaid >= payable && payable > 0
            ? "paid"
            : booking.amountPaid > 0
              ? "partial"
              : "pending";
        await booking.save();
      }
    }

    return NextResponse.json(
      { status: 201, data: payment, message: "Payment recorded successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("PAYMENTS POST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to record payment" },
      { status: 500 }
    );
  }
}
