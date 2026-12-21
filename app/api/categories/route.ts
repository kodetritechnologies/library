import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Category from "@/lib/db/models/Category";
import Gallery from "@/lib/db/models/Gallery";
import Expense from "@/lib/db/models/Expense";
import Testimonial from "@/lib/db/models/Testimonial";
import { slugify } from "@/lib/helpers/slugify";
import { getAdminSession } from "@/lib/auth";

const DEFAULT_GALLERY_CATEGORIES = [
  { name: "Study Space", description: "Main peaceful study hall interiors" },
  { name: "Seating", description: "Reserved desks, chairs & cabins" },
  { name: "Reading", description: "Reading rooms & quiet zones" },
  { name: "Library", description: "Entrance, shelves & campus views" },
];

const DEFAULT_REVIEW_CATEGORIES = [
  { name: "School Student", description: "School learners and board aspirants" },
  { name: "College Student", description: "University and college students" },
  { name: "Competitive Exam Aspirant", description: "UPSC, MPPSC, SSC, NEET, JEE, CA" },
  { name: "Other", description: "Other readers and working professionals" },
];

async function ensureDefaultCategories() {
  const existingGalleryCount = await Category.countDocuments({
    type: "gallery",
    deletedAt: null,
  });
  if (existingGalleryCount === 0) {
    for (const cat of DEFAULT_GALLERY_CATEGORIES) {
      const slug = slugify(cat.name);
      const exists = await Category.findOne({ slug, type: "gallery", deletedAt: null }).lean();
      if (!exists) {
        await Category.create({
          name: cat.name,
          slug,
          type: "gallery",
          description: cat.description,
          isActive: true,
        });
      }
    }
  }

  // Migrate any legacy "general" categories to clear "review" type
  await Category.collection.updateMany(
    { type: "general", deletedAt: null },
    { $set: { type: "review" } }
  );

  const existingReviewCount = await Category.countDocuments({
    type: "review",
    deletedAt: null,
  });
  if (existingReviewCount === 0) {
    for (const cat of DEFAULT_REVIEW_CATEGORIES) {
      const slug = slugify(cat.name);
      const exists = await Category.findOne({ slug, type: "review", deletedAt: null }).lean();
      if (!exists) {
        await Category.create({
          name: cat.name,
          slug,
          type: "review",
          description: cat.description,
          isActive: true,
        });
      }
    }
  }
}

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    await ensureDefaultCategories();

    const type = req.nextUrl.searchParams.get("type");
    const activeOnly = req.nextUrl.searchParams.get("active");
    const search = (req.nextUrl.searchParams.get("search") || "").trim();
    const withCounts = req.nextUrl.searchParams.get("withCounts") === "true";

    const query: Record<string, unknown> = { deletedAt: null };
    if (type) query.type = type;
    if (activeOnly === "true") query.isActive = true;
    if (search) {
      query.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    }

    const list = await Category.find(query).sort({ name: 1 }).lean();

    if (!withCounts) {
      return NextResponse.json({
        status: 200,
        data: list.map((c) => ({ ...c, isActive: c.isActive !== false })),
      });
    }

    const [galleryItems, expenseItems, reviewItems] = await Promise.all([
      !type || type === "gallery"
        ? Gallery.find({ deletedAt: null }).select("category image isActive").lean()
        : Promise.resolve([]),
      !type || type === "expense"
        ? Expense.find({ deletedAt: null }).select("category amount").lean()
        : Promise.resolve([]),
      !type || type === "review"
        ? Testimonial.find({ deletedAt: null }).select("role").lean()
        : Promise.resolve([]),
    ]);

    const galStats = new Map<string, { total: number; active: number; cover: string }>();
    for (const g of galleryItems) {
      const key = String(g.category || "").trim();
      const curr = galStats.get(key) || { total: 0, active: 0, cover: "" };
      curr.total += 1;
      if (g.isActive !== false) curr.active += 1;
      if (!curr.cover && g.image) curr.cover = g.image;
      galStats.set(key, curr);
    }

    const expStats = new Map<string, { total: number; amount: number }>();
    for (const e of expenseItems) {
      const key = String(e.category || "").trim();
      const curr = expStats.get(key) || { total: 0, amount: 0 };
      curr.total += 1;
      curr.amount += Number(e.amount || 0);
      expStats.set(key, curr);
    }

    const revStats = new Map<string, number>();
    for (const r of reviewItems) {
      const key = String(r.role || "").trim();
      revStats.set(key, (revStats.get(key) || 0) + 1);
    }

    const enriched = list.map((c) => {
      if (c.type === "expense") {
        const s = expStats.get(c.name) || { total: 0, amount: 0 };
        return {
          ...c,
          isActive: c.isActive !== false,
          itemCount: s.total,
          totalAmount: s.amount,
        };
      }
      if (c.type === "review") {
        return {
          ...c,
          isActive: c.isActive !== false,
          itemCount: revStats.get(c.name) || 0,
        };
      }
      const s = galStats.get(c.name) || { total: 0, active: 0, cover: "" };
      return {
        ...c,
        isActive: c.isActive !== false,
        itemCount: s.total,
        activeItemCount: s.active,
        cover: s.cover,
      };
    });

    return NextResponse.json({ status: 200, data: enriched });
  } catch (error) {
    console.error("CATEGORIES GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch categories" },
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
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const type =
      body.type === "expense" || body.type === "review" ? body.type : "gallery";

    if (!name || name.length < 2) {
      return NextResponse.json(
        { message: "Category name must be at least 2 characters." },
        { status: 400 }
      );
    }
    if (name.length > 60) {
      return NextResponse.json(
        { message: "Category name cannot exceed 60 characters." },
        { status: 400 }
      );
    }

    const slug = slugify(name);
    const exists = await Category.findOne({ slug, type, deletedAt: null }).lean();
    if (exists) {
      return NextResponse.json(
        { message: `Category "${name}" already exists.` },
        { status: 409 }
      );
    }

    const created = await Category.create({
      name,
      slug,
      type,
      description,
      isActive: true,
    });

    return NextResponse.json(
      {
        status: 201,
        data: { ...created.toObject(), isActive: true, itemCount: 0, activeItemCount: 0, cover: "" },
        message: `Category "${name}" created!`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("CATEGORIES POST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to create category" },
      { status: 500 }
    );
  }
}
