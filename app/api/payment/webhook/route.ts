import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import dbConnect from "@/lib/db/dbConnect";
import PaymentConfig from "@/lib/db/models/PaymentConfig";
import Booking from "@/lib/db/models/Booking";
import Payment from "@/lib/db/models/Payment";
import Coupon from "@/lib/db/models/Coupon";
import { resolvePaymentMode } from "@/lib/payment-mode";
import { getTodayIso } from "@/lib/booking-utils";

function makeReceiptNumber(): string {
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `AAI-${ymd}-${rand}`;
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");
    if (!signature) {
      return NextResponse.json(
        { success: false, error: "Missing Razorpay webhook signature" },
        { status: 400 }
      );
    }

    await dbConnect();
    const settings = await PaymentConfig.findOne({ provider: "razorpay" }).lean();
    const isLive = resolvePaymentMode(settings?.mode) === "live";
    const webhookSecret =
      settings?.webhookSecret ||
      process.env.RAZORPAY_WEBHOOK_SECRET ||
      (isLive ? settings?.liveKeySecret : settings?.testKeySecret);

    if (!webhookSecret) {
      return NextResponse.json(
        { success: false, error: "Webhook secret not configured" },
        { status: 500 }
      );
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret.trim())
      .update(rawBody)
      .digest("hex");

    const expectedBuf = Buffer.from(expectedSignature, "hex");
    const receivedBuf = Buffer.from(String(signature), "hex");
    const signatureValid =
      expectedBuf.length === receivedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!signatureValid) {
      return NextResponse.json(
        { success: false, error: "Invalid webhook signature" },
        { status: 401 }
      );
    }

    const event = JSON.parse(rawBody);
    const eventType: string = event?.event || "";
    const paymentEntity = event?.payload?.payment?.entity;
    const orderEntity = event?.payload?.order?.entity;
    const rzpOrderId = paymentEntity?.order_id || orderEntity?.id;
    const rzpPaymentId = paymentEntity?.id;

    if (!rzpOrderId) {
      return NextResponse.json({ success: true, ignored: true });
    }

    const booking = await Booking.findOne({ razorpayOrderId: rzpOrderId });
    if (!booking) {
      return NextResponse.json({ success: true, notFound: true });
    }

    if (eventType === "payment.captured" || eventType === "order.paid") {
      const paidNow = Math.max(
        0,
        booking.planPrice - (booking.discount || 0) - (booking.amountPaid || 0)
      );
      booking.status = "confirmed";
      booking.paymentStatus = "paid";
      booking.paymentMode = "Online";
      if (rzpPaymentId) booking.razorpayPaymentId = rzpPaymentId;
      booking.amountPaid = Math.max(
        booking.amountPaid || 0,
        booking.planPrice - (booking.discount || 0)
      );
      await booking.save();

      const txRef = rzpPaymentId || rzpOrderId;
      const existingPayment = txRef
        ? await Payment.findOne({ transactionRef: txRef }).lean()
        : null;

      if (!existingPayment && (paidNow > 0 || booking.amountPaid > 0)) {
        await Payment.create({
          receiptNumber: makeReceiptNumber(),
          bookingId: String(booking._id),
          customerId: booking.customerId,
          customerName: booking.customerName,
          customerEmail: booking.customerEmail,
          customerPhone: booking.customerPhone,
          planName: booking.planName,
          seatNumber: booking.seatNumber,
          amount: paidNow > 0 ? paidNow : booking.amountPaid,
          discount: booking.discount || 0,
          securityDeposit: booking.securityDeposit || 0,
          paymentMode: "Online",
          transactionRef: txRef,
          status: "paid",
          paidAt: getTodayIso(),
          notes: `Razorpay webhook (${eventType})`,
          collectedBy: "Razorpay (Webhook)",
        });

        const couponMatch = String(booking.notes || "").match(/Coupon:\s*([A-Z0-9_-]+)/i);
        if (couponMatch?.[1]) {
          await Coupon.updateOne(
            { code: couponMatch[1].toUpperCase() },
            { $inc: { usedCount: 1 } }
          );
        }
      }
    } else if (eventType === "payment.failed" && booking.paymentStatus !== "paid") {
      const reason = paymentEntity?.error_description || "Payment failed via webhook";
      booking.notes = booking.notes ? `${booking.notes} | ${reason}` : reason;
      await booking.save();
    }

    return NextResponse.json({ success: true, event: eventType });
  } catch (error: unknown) {
    console.error("RAZORPAY WEBHOOK ERROR:", error);
    const message =
      error instanceof Error ? error.message : "Webhook processing failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
