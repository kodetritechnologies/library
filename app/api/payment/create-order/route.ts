import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import dbConnect from "@/lib/db/dbConnect";
import PaymentConfig from "@/lib/db/models/PaymentConfig";
import Booking from "@/lib/db/models/Booking";
import Plan from "@/lib/db/models/Plan";
import Coupon from "@/lib/db/models/Coupon";
import Customer from "@/lib/db/models/Customer";
import { getCustomerSession } from "@/lib/auth";
import { resolveReferralDiscount } from "@/lib/helpers/referral";
import { resolvePaymentMode } from "@/lib/payment-mode";
import {
  computeEndDate,
  getTodayIso,
  shiftsConflict,
} from "@/lib/booking-utils";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json(
        { success: false, error: "Please sign in to proceed with payment." },
        { status: 401 }
      );
    }

    await dbConnect();
    const body = await req.json();

    let booking = body.bookingId
      ? await Booking.findOne({
          _id: body.bookingId,
          deletedAt: null,
          $or: [{ customerId: customer.id }, { customerEmail: customer.email }],
        })
      : null;

    if (!booking) {
      const planId = body.planId ? String(body.planId) : "";
      const plan = planId ? await Plan.findById(planId).lean() : null;
      if (!plan) {
        return NextResponse.json(
          { success: false, error: "Please select a valid membership plan." },
          { status: 400 }
        );
      }

      const shift = String(body.shift || "Morning (6 AM - 12 PM)").trim();
      const startDate = String(body.startDate || getTodayIso()).trim();
      const billing = String(plan.billingPeriod || "Monthly").toLowerCase();
      const durationDays = billing.includes("day") || billing.includes("daily")
        ? 1
        : billing.includes("week")
          ? 7
          : billing.includes("quarter")
            ? 90
            : billing.includes("half")
              ? 180
              : billing.includes("year") || billing.includes("annual")
                ? 365
                : 30;
      const endDate = computeEndDate(startDate, durationDays);
      const seatNumber = body.seatNumber
        ? String(body.seatNumber).trim().toUpperCase()
        : undefined;
      const customerPhone = String(body.customerPhone || "").trim();
      const notes = String(body.notes || "").trim();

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
          .select("shift")
          .lean();

        const conflict = existing.find((b) => shiftsConflict(b.shift, shift));
        if (conflict) {
          return NextResponse.json(
            {
              success: false,
              error: `Seat ${seatNumber} is already booked for "${conflict.shift}" shift.`,
            },
            { status: 409 }
          );
        }
      }

      let discount = 0;
      let appliedCode = "";
      let isReferralDiscount = false;
      const couponCode = body.couponCode
        ? String(body.couponCode).trim().toUpperCase()
        : "";
      if (couponCode) {
        const coupon = await Coupon.findOne({
          code: couponCode,
          isActive: true,
          deletedAt: null,
        }).lean();
        if (coupon && (!coupon.validTill || coupon.validTill >= getTodayIso())) {
          const meetsMin = !coupon.minAmount || plan.price >= coupon.minAmount;
          const withinLimit =
            !coupon.maxUses ||
            coupon.maxUses <= 0 ||
            (coupon.usedCount || 0) < coupon.maxUses;
          if (meetsMin && withinLimit) {
            discount =
              coupon.discountType === "percent"
                ? Math.round((plan.price * coupon.discountValue) / 100)
                : Math.min(plan.price, coupon.discountValue);
            appliedCode = coupon.code;
          }
        } else {
          const ref = await resolveReferralDiscount({
            code: couponCode,
            price: plan.price,
            customerId: customer.id,
            customerEmail: customer.email,
          });
          if (ref.valid) {
            discount = ref.discount;
            appliedCode = ref.code;
            isReferralDiscount = true;
            await Customer.updateOne(
              {
                _id: customer.id,
                $or: [{ referredBy: "" }, { referredBy: { $exists: false } }],
              },
              { $set: { referredBy: ref.code } }
            ).catch(() => {});
          }
        }
      }

      booking = await Booking.create({
        customerId: customer.id,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone,
        planId: String(plan._id),
        planName: plan.name,
        planPrice: plan.price,
        discount,
        couponCode: appliedCode && discount > 0 && !isReferralDiscount ? appliedCode : undefined,
        seatNumber,
        shift,
        startDate,
        endDate,
        durationDays,
        notes:
          appliedCode && discount > 0
            ? `${notes ? notes + " | " : ""}${isReferralDiscount ? "Referral" : "Coupon"}: ${appliedCode} (-₹${discount})`
            : notes,
        status: "new",
        paymentStatus: "pending",
        paymentMode: "Online",
      });
    }

    const payable = Math.max(
      0,
      Number(booking.planPrice || 0) -
        Number(booking.discount || 0) -
        Number(booking.amountPaid || 0)
    );
    if (payable <= 0) {
      return NextResponse.json(
        { success: false, error: "This booking is already fully paid." },
        { status: 400 }
      );
    }

    const settings = await PaymentConfig.findOne({ provider: "razorpay" }).lean();
    const effectiveMode = resolvePaymentMode(settings?.mode);
    const isLive = effectiveMode === "live";

    const keyId =
      (isLive ? settings?.liveKeyId : settings?.testKeyId) ||
      (isLive
        ? process.env.RAZORPAY_LIVE_KEY_ID || process.env.RAZORPAY_KEY_ID
        : process.env.RAZORPAY_TEST_KEY_ID || process.env.RAZORPAY_KEY_ID) ||
      "";
    const keySecret =
      (isLive ? settings?.liveKeySecret : settings?.testKeySecret) ||
      (isLive
        ? process.env.RAZORPAY_LIVE_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET
        : process.env.RAZORPAY_TEST_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET) ||
      "";

    const currency = settings?.currency || "INR";
    const amountInPaise = Math.round(payable * 100);
    const receiptId = `AAI_${String(booking._id).slice(-8)}_${Date.now()}`.slice(0, 40);

    // Demo fallback only in non-production when demo payments are explicitly enabled or test keys aren't configured
    const shouldUseDemo =
      !isLive &&
      process.env.NODE_ENV !== "production" &&
      (process.env.ALLOW_DEMO_PAYMENTS === "true" || !keyId || !keySecret || (settings && !settings.isActive));

    if (shouldUseDemo) {
      const demoOrderId = `demo_order_${Date.now()}`;
      booking.razorpayOrderId = demoOrderId;
      booking.isDemoOrder = true;
      await booking.save();

      return NextResponse.json({
        success: true,
        isDemo: true,
        orderId: demoOrderId,
        amount: amountInPaise,
        displayAmount: payable,
        currency,
        keyId: "demo_test_key",
        dbBookingId: String(booking._id),
        mode: "test",
      });
    }

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          success: false,
          error: "Razorpay LIVE credentials are not configured. Please contact admin.",
        },
        { status: 400 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId.trim(),
      key_secret: keySecret.trim(),
    });

    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency,
      receipt: receiptId,
      notes: {
        bookingId: String(booking._id),
        planName: booking.planName,
        seatNumber: booking.seatNumber || "Auto",
        customerName: booking.customerName,
      },
    });

    booking.razorpayOrderId = rzpOrder.id;
    booking.isDemoOrder = false;
    await booking.save();

    return NextResponse.json({
      success: true,
      isDemo: false,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      displayAmount: payable,
      currency: rzpOrder.currency,
      keyId,
      dbBookingId: String(booking._id),
      mode: effectiveMode,
    });
  } catch (error: unknown) {
    console.error("RAZORPAY CREATE ORDER ERROR:", error);
    const err = error as { error?: { description?: string }; message?: string };
    return NextResponse.json(
      {
        success: false,
        error:
          err?.error?.description ||
          err?.message ||
          "Failed to create Razorpay order.",
      },
      { status: 500 }
    );
  }
}
