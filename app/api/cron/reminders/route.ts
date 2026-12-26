import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Booking from "@/lib/db/models/Booking";
import { getAdminSession } from "@/lib/auth";
import { sendWhatsAppMessage } from "@/lib/whatsapp";
import { sendEmail } from "@/lib/email";
import { computeEndDate, getTodayIso } from "@/lib/booking-utils";

function isValidBearerToken(authHeader: string, secret: string): boolean {
  if (!secret || !authHeader) return false;
  const expected = Buffer.from(`Bearer ${secret}`, "utf8");
  const received = Buffer.from(authHeader, "utf8");
  if (expected.length !== received.length) return false;
  return crypto.timingSafeEqual(expected, received);
}

export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET || "";
  const authHeader = req.headers.get("authorization") || "";
  const hasValidCron = isValidBearerToken(authHeader, cronSecret);
  const admin = hasValidCron ? null : await getAdminSession();

  if (!hasValidCron && !admin) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();
  const today = getTodayIso();
  const in3Days = computeEndDate(today, 4);
  const force = req.nextUrl.searchParams.get("force") === "true";

  const query: Record<string, unknown> = {
    deletedAt: null,
    status: "confirmed",
    $or: [
      { endDate: { $gte: today, $lte: in3Days } },
      { endDate: { $exists: true, $ne: "", $lt: today } },
      { paymentStatus: { $in: ["pending", "partial"] } },
    ],
  };
  if (!force) {
    query.lastReminderSentAt = { $ne: today };
  }

  const bookings = await Booking.find(query).lean();

  let emailSent = 0;
  let whatsappSent = 0;
  let skipped = 0;

  for (const b of bookings) {
    const due = Math.max(
      0,
      (b.planPrice || 0) - (b.discount || 0) - (b.amountPaid || 0)
    );
    const isExpired = Boolean(b.endDate && b.endDate < today);
    const isExpiringSoon = Boolean(
      b.endDate && b.endDate >= today && b.endDate <= in3Days
    );

    const subject = isExpired
      ? "Membership Expired — Apna Abhyas Indore"
      : isExpiringSoon
        ? "Membership Expiring Soon — Apna Abhyas Indore"
        : "Fee Reminder — Apna Abhyas Indore";

    const lines = [
      `Namaste ${b.customerName},`,
      isExpired
        ? `Your seat ${b.seatNumber || ""} (${b.planName}) expired on ${b.endDate}. Please renew to continue uninterrupted study.`
        : isExpiringSoon
          ? `Your seat ${b.seatNumber || ""} (${b.planName}) is expiring on ${b.endDate}. Renew early to retain your seat.`
          : `Reminder for your ${b.planName} booking (Seat ${b.seatNumber || "Auto"}).`,
      due > 0 ? `Pending Fee Due: ₹${due}.` : "",
      "Thank you — Apna Abhyas Indore",
    ].filter(Boolean);
    const text = lines.join("\n");

    let anySent = false;
    if (b.customerPhone) {
      const wa = await sendWhatsAppMessage(b.customerPhone, text);
      if (wa.sent) {
        whatsappSent++;
        anySent = true;
      }
    }
    if (
      b.customerEmail &&
      !b.customerEmail.endsWith("@otp.apnaabhyasindore.com")
    ) {
      const em = await sendEmail({ to: b.customerEmail, subject, text });
      if (em.sent) {
        emailSent++;
        anySent = true;
      }
    }
    if (!anySent) {
      skipped++;
    } else {
      await Booking.updateOne(
        { _id: b._id },
        { $set: { lastReminderSentAt: today } }
      );
    }
  }

  return NextResponse.json({
    status: 200,
    totalMatched: bookings.length,
    emailSent,
    whatsappSent,
    skipped,
    message: `Processed ${bookings.length} bookings (Email: ${emailSent}, WhatsApp: ${whatsappSent}, Skipped/No Provider: ${skipped}).`,
  });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
