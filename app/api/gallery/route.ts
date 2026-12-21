import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Gallery from "@/lib/db/models/Gallery";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { slugify } from "@/lib/helpers/slugify";
import { getAdminSession } from "@/lib/auth";
import { firstError, validateGalleryItem } from "@/lib/settings-validation";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    await ensureSeeded();

    const options = generateOptions(req, { createdAt: 1 });
    const search = req.nextUrl.searchParams.get("search");
    const category = req.nextUrl.searchParams.get("category");
    const activeOnly = req.nextUrl.searchParams.get("active");

    const query: Record<string, unknown> = { deletedAt: null };
    if (activeOnly === "true") query.isActive = true;
    if (category && category !== "All") query.category = category;

    const searchConditions = generateSearchQuery(search, ["name", "category"]);
    Object.assign(query, searchConditions);

    const items = await Gallery.paginate(query, options);
    return NextResponse.json({ status: 200, data: items });
  } catch (error) {
    console.error("GALLERY GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch gallery" },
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
    const category = String(body.category || "Study Space").trim();
    const image = String(body.image || "").trim();

    const errors = validateGalleryItem({ name, category, image });
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { message: firstError(errors), errors },
        { status: 400 }
      );
    }

    const item = await Gallery.create({
      name,
      slug: slugify(name),
      type: String(body.type || "image").trim(),
      category,
      image,
      icon: String(body.icon || "BookOpen").trim(),
      isActive: body.isActive !== false,
    });

    return NextResponse.json(
      { status: 201, data: item, message: "Gallery item created" },
      { status: 201 }
    );
  } catch (error) {
    console.error("GALLERY POST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to create gallery item" },
      { status: 500 }
    );
  }
}
