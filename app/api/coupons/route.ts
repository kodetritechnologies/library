import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Coupon from "@/lib/db/models/Coupon";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getSuperAdminSession } from "@/lib/auth";
import { firstError, validateCouponItem } from "@/lib/settings-validation";

export async function GET(req: NextRequest) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const options = generateOptions(req);
    const search = req.nextUrl.searchParams.get("search");
    const query: Record<string, unknown> = { deletedAt: null };
    const searchConditions = generateSearchQuery(search, ["code", "discountType"]);
    if (Object.keys(searchConditions).length > 0) query.$and = [searchConditions];
    const coupons = await Coupon.paginate(query, options);
    return NextResponse.json({ status: 200, data: coupons });
  } catch (error) {
    console.error("COUPONS GET ERROR:", error);
    return NextResponse.json({ message: "Failed to fetch coupons" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    const discountType = body.discountType === "percent" ? "percent" : "flat";
    const errors = validateCouponItem({
      code,
      discountType,
      discountValue: body.discountValue,
      minAmount: body.minAmount,
      maxUses: body.maxUses,
    });
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { message: firstError(errors), errors },
        { status: 400 }
      );
    }

    const discountValue = Number(body.discountValue);
    const exists = await Coupon.findOne({ code, deletedAt: null }).lean();
    if (exists) {
      return NextResponse.json({ message: `Coupon ${code} already exists` }, { status: 409 });
    }
    const coupon = await Coupon.create({
      code,
      discountType,
      discountValue,
      minAmount: Math.max(0, Number(body.minAmount) || 0),
      maxUses: Math.max(0, Number(body.maxUses) || 0),
      validTill: body.validTill ? String(body.validTill).trim() : undefined,
      isActive: true,
    });
    return NextResponse.json({ status: 201, data: coupon, message: `Coupon ${code} created` }, { status: 201 });
  } catch (error) {
    console.error("COUPONS POST ERROR:", error);
    return NextResponse.json({ message: "Failed to create coupon" }, { status: 500 });
  }
}
