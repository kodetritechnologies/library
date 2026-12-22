import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Coupon from "@/lib/db/models/Coupon";
import { getTodayIso } from "@/lib/booking-utils";
import { getCustomerSession } from "@/lib/auth";
import { resolveReferralDiscount } from "@/lib/helpers/referral";

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    const price = Math.max(0, Number(body.price) || 0);

    if (!code) {
      return NextResponse.json({ message: "Enter a coupon code" }, { status: 400 });
    }

    const coupon = await Coupon.findOne({
      code,
      isActive: true,
      deletedAt: null,
    }).lean();

    if (!coupon) {
      const customer = await getCustomerSession();
      const ref = await resolveReferralDiscount({
        code,
        price,
        customerId: customer?.id,
        customerEmail: customer?.email,
      });
      if (ref.valid) {
        return NextResponse.json({
          valid: true,
          isReferral: true,
          code: ref.code,
          discount: ref.discount,
          finalAmount: Math.max(0, price - ref.discount),
          message: ref.message,
        });
      }
      return NextResponse.json(
        { message: ref.message || "Invalid or inactive coupon code" },
        { status: 404 }
      );
    }

    if (coupon.validTill && coupon.validTill < getTodayIso()) {
      return NextResponse.json({ message: "This coupon has expired" }, { status: 400 });
    }

    if (coupon.minAmount && price < coupon.minAmount) {
      return NextResponse.json(
        { message: `Minimum order amount of ₹${coupon.minAmount} required for this coupon.` },
        { status: 400 }
      );
    }

    if (coupon.maxUses && coupon.maxUses > 0 && (coupon.usedCount || 0) >= coupon.maxUses) {
      return NextResponse.json(
        { message: "This coupon usage limit has been reached." },
        { status: 400 }
      );
    }

    const discount =
      coupon.discountType === "percent"
        ? Math.round((price * coupon.discountValue) / 100)
        : Math.min(price, coupon.discountValue);

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discount,
      finalAmount: Math.max(0, price - discount),
      message: `Coupon ${coupon.code} applied! You save ₹${discount}.`,
    });
  } catch (error) {
    console.error("COUPON VALIDATE ERROR:", error);
    return NextResponse.json({ message: "Failed to validate coupon" }, { status: 500 });
  }
}
