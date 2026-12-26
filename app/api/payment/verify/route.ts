import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import dbConnect from "@/lib/db/dbConnect";
import PaymentConfig from "@/lib/db/models/PaymentConfig";
import Booking from "@/lib/db/models/Booking";
import Payment from "@/lib/db/models/Payment";
import Coupon from "@/lib/db/models/Coupon";
import { getCustomerSession } from "@/lib/auth";
import { resolvePaymentMode } from "@/lib/payment-mode";
import { getTodayIso } from "@/lib/booking-utils";
import { makeReceiptNumber } from "@/lib/helpers/receipt-number";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      dbBookingId,
      isDemo,
    } = body;

    if (!isDemo && (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature)) {
      return NextResponse.json(
        { success: false, error: "Missing required Razorpay verification parameters" },
        { status: 400 }
      );
    }

    await dbConnect();
    const settings = await PaymentConfig.findOne({ provider: "razorpay" }).lean();
    const isLive = resolvePaymentMode(settings?.mode) === "live";

    const booking = isDemo
      ? dbBookingId
        ? await Booking.findById(dbBookingId)
        : null
      : await Booking.findOne({ razorpayOrderId: razorpay_order_id });

    if (!booking) {
      return NextResponse.json(
        { success: false, error: "Booking not found for this payment order" },
        { status: 404 }
      );
    }

    if (!isDemo && dbBookingId && String(booking._id) !== String(dbBookingId)) {
      return NextResponse.json(
        { success: false, error: "Order does not match the specified booking" },
        { status: 400 }
      );
    }

    if (isDemo) {
      if (isLive || process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { success: false, error: "Demo payment is disabled in LIVE mode." },
          { status: 403 }
        );
      }
      const customer = await getCustomerSession();
      if (!customer) {
        return NextResponse.json(
          { success: false, error: "Please sign in to verify demo payment." },
          { status: 401 }
        );
      }
      const isOwner =
        booking.customerId === customer.id ||
        booking.customerEmail === customer.email;
      if (!isOwner) {
        return NextResponse.json(
          { success: false, error: "Forbidden: not your booking." },
          { status: 403 }
        );
      }
      if (!booking.isDemoOrder) {
        return NextResponse.json(
          { success: false, error: "Invalid demo order." },
          { status: 400 }
        );
      }

      const paidNow = Math.max(
        0,
        booking.planPrice - (booking.discount || 0) - (booking.amountPaid || 0)
      );
      const demoPayId = razorpay_payment_id || `demo_pay_${Date.now()}`;
      booking.status = "confirmed";
      booking.paymentStatus = "paid";
      booking.paymentMode = "Online";
      booking.amountPaid = booking.planPrice - (booking.discount || 0);
      booking.razorpayPaymentId = demoPayId;
      await booking.save();

      if (paidNow > 0) {
        await Payment.create({
          receiptNumber: makeReceiptNumber(),
          bookingId: String(booking._id),
          customerId: booking.customerId,
          customerName: booking.customerName,
          customerEmail: booking.customerEmail,
          customerPhone: booking.customerPhone,
          planName: booking.planName,
          seatNumber: booking.seatNumber,
          amount: paidNow,
          discount: booking.discount || 0,
          securityDeposit: booking.securityDeposit || 0,
          paymentMode: "Online",
          transactionRef: demoPayId,
          status: "paid",
          paidAt: getTodayIso(),
          notes: "Razorpay Test/Demo online payment",
          collectedBy: "Razorpay (Demo)",
        });
      }

      return NextResponse.json({
        success: true,
        message: "Demo payment verified! Your seat is confirmed.",
        booking,
      });
    }

    const keySecret =
      (isLive ? settings?.liveKeySecret : settings?.testKeySecret) ||
      (isLive
        ? process.env.RAZORPAY_LIVE_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET
        : process.env.RAZORPAY_TEST_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET) ||
      "";

    if (!keySecret) {
      return NextResponse.json(
        { success: false, error: "Secret key not configured for signature verification" },
        { status: 500 }
      );
    }

    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", keySecret.trim())
      .update(text)
      .digest("hex");

    const expectedBuf = Buffer.from(expectedSignature, "hex");
    const receivedBuf = Buffer.from(String(razorpay_signature), "hex");
    const signatureValid =
      expectedBuf.length === receivedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!signatureValid) {
      booking.notes = `${booking.notes ? booking.notes + " | " : ""}Signature verification failed`;
      await booking.save();
      return NextResponse.json(
        { success: false, error: "Payment verification failed: Invalid signature." },
        { status: 400 }
      );
    }

    const totalPayable = Math.max(0, booking.planPrice - (booking.discount || 0));
    const paidNow = Math.max(0, totalPayable - (booking.amountPaid || 0));

    // Atomically transition booking to paid so concurrent verify/webhook calls do not double-count
    const transitioned = await Booking.findOneAndUpdate(
      { _id: booking._id, paymentStatus: { $ne: "paid" } },
      {
        $set: {
          status: "confirmed",
          paymentStatus: "paid",
          paymentMode: "Online",
          amountPaid: totalPayable,
          razorpayPaymentId: razorpay_payment_id,
        },
      },
      { new: true }
    );

    const effectiveBooking = transitioned || booking;

    if (paidNow > 0 && transitioned) {
      try {
        await Payment.create({
          receiptNumber: makeReceiptNumber(),
          bookingId: String(booking._id),
          customerId: booking.customerId,
          customerName: booking.customerName,
          customerEmail: booking.customerEmail,
          customerPhone: booking.customerPhone,
          planName: booking.planName,
          seatNumber: booking.seatNumber,
          amount: paidNow,
          discount: booking.discount || 0,
          securityDeposit: booking.securityDeposit || 0,
          paymentMode: "Online",
          transactionRef: razorpay_payment_id,
          status: "paid",
          paidAt: getTodayIso(),
          notes: `Razorpay online payment (${razorpay_order_id})`,
          collectedBy: "Razorpay",
        });
      } catch (err: unknown) {
        const dup = (err as { code?: number })?.code === 11000;
        if (!dup) throw err;
      }

      if (booking.couponCode) {
        await Coupon.updateOne(
          { code: booking.couponCode.toUpperCase() },
          { $inc: { usedCount: 1 } }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Payment verified! Your seat is confirmed.",
      booking: effectiveBooking,
    });
  } catch (error: unknown) {
    console.error("RAZORPAY VERIFY ERROR:", error);
    const message =
      error instanceof Error ? error.message : "Failed to verify payment";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
