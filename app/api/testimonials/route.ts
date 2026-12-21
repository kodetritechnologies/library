import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Testimonial from "@/lib/db/models/Testimonial";
import Customer from "@/lib/db/models/Customer";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { firstError, isValidEmail, validateReviewItem } from "@/lib/settings-validation";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    await ensureSeeded();

    const admin = await getAdminSession();
    const options = generateOptions(req);
    const search = req.nextUrl.searchParams.get("search");
    const status = req.nextUrl.searchParams.get("status");
    const rating = req.nextUrl.searchParams.get("rating");

    const query: Record<string, unknown> = { deletedAt: null };
    if (admin) {
      if (status) {
        query.status = status;
      }
    } else {
      query.status = "approved";
      query.isActive = { $ne: false };
    }
    if (rating && !Number.isNaN(Number(rating))) {
      query.rating = Number(rating);
    }

    const searchConditions = generateSearchQuery(search, ["name", "role", "message"]);
    Object.assign(query, searchConditions);

    const paginateOptions = admin
      ? options
      : ({ ...options, select: "-email" } as Record<string, unknown>);

    const [reviews, summaryAgg] = await Promise.all([
      Testimonial.paginate(query, paginateOptions),
      admin
        ? Promise.resolve([])
        : Testimonial.aggregate([
            {
              $match: {
                deletedAt: null,
                status: "approved",
                isActive: { $ne: false },
              },
            },
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                avgRating: { $avg: "$rating" },
              },
            },
          ]),
    ]);

    const summary = summaryAgg[0]
      ? {
          totalApproved: Number(summaryAgg[0].total || 0),
          avgRating: Number(summaryAgg[0].avgRating || 5).toFixed(1),
        }
      : undefined;

    return NextResponse.json({
      status: 200,
      data: summary ? { ...reviews, summary } : reviews,
    });
  } catch (error) {
    console.error("TESTIMONIALS GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`review:${ip}`, 8, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: "Too many review submissions. Please wait a minute." },
        { status: 429 }
      );
    }
    await dbConnect();
    const [admin, customerSession] = await Promise.all([
      getAdminSession(),
      getCustomerSession(),
    ]);
    const body = await req.json();

    let loggedCustomer: { name?: string; email?: string; avatar?: string } | null = null;
    if (customerSession) {
      loggedCustomer = await Customer.findById(customerSession.id)
        .select("name email avatar")
        .lean();
    }

    const rawName = String(body.name || "").trim();
    const name = loggedCustomer?.name
      ? rawName || loggedCustomer.name
      : rawName || "Guest User";
    const message = String(body.message || "").trim();
    const role = String(body.role || "Student").trim();
    const email = loggedCustomer?.email
      ? String(body.email || loggedCustomer.email).trim().toLowerCase()
      : String(body.email || "").trim().toLowerCase();
    const image = String(body.image || loggedCustomer?.avatar || "").trim() || undefined;
    const ratingRaw = body.rating === "" || body.rating === undefined ? 5 : Number(body.rating);

    const errors = validateReviewItem({ name, role, rating: ratingRaw, message });
    if (email && !isValidEmail(email)) {
      errors.email = "Enter a valid email address.";
    }
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { message: firstError(errors), errors },
        { status: 400 }
      );
    }

    const rating = Math.min(5, Math.max(1, ratingRaw));

    const review = await Testimonial.create({
      name,
      email: email || undefined,
      role,
      image,
      message,
      rating,
      status: admin ? body.status || "approved" : "pending",
      isActive: true,
    });

    return NextResponse.json(
      {
        status: 201,
        data: review,
        message: admin
          ? "Review added successfully"
          : "Thank you! Your review has been submitted for approval.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("TESTIMONIALS POST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to submit review" },
      { status: 500 }
    );
  }
}
