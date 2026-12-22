import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Plan from "@/lib/db/models/Plan";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { slugify } from "@/lib/helpers/slugify";
import { getSuperAdminSession } from "@/lib/auth";
import { firstError, validatePlanItem } from "@/lib/settings-validation";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    await ensureSeeded();

    const options = generateOptions(req, { price: 1 });
    const search = req.nextUrl.searchParams.get("search");
    const activeOnly = req.nextUrl.searchParams.get("active");

    const query: Record<string, unknown> = { deletedAt: null };
    if (activeOnly === "true") {
      query.isActive = true;
    }

    const searchConditions = generateSearchQuery(search, ["name", "description", "duration"]);
    Object.assign(query, searchConditions);

    const plans = await Plan.paginate(query, options);
    return NextResponse.json({ status: 200, data: plans });
  } catch (error) {
    console.error("PLANS GET ERROR:", error);
    return NextResponse.json({ message: "Failed to fetch plans" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const name = String(body.name || "").trim();
    const duration = String(body.duration || "").trim();
    const priceRaw = body.price;
    const price = Number(priceRaw);

    const errors = validatePlanItem({ name, duration, price: priceRaw });
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { message: firstError(errors), errors },
        { status: 400 }
      );
    }

    const features = Array.isArray(body.features)
      ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
      : String(body.features || "")
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean);

    const plan = await Plan.create({
      name,
      slug: slugify(name),
      duration,
      price,
      billingPeriod: String(body.billingPeriod || "Monthly").trim(),
      description: String(body.description || "").trim(),
      icon: String(body.icon || "Clock").trim(),
      features,
      isBestValue: Boolean(body.isBestValue),
      isActive: body.isActive !== false,
    });

    return NextResponse.json(
      { status: 201, data: plan, message: "Plan created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("PLANS POST ERROR:", error);
    return NextResponse.json({ message: "Failed to create plan" }, { status: 500 });
  }
}
