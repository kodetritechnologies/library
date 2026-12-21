import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Facility from "@/lib/db/models/Facility";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { slugify } from "@/lib/helpers/slugify";
import { getAdminSession } from "@/lib/auth";
import { firstError, validateFacilityItem } from "@/lib/settings-validation";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    await ensureSeeded();

    const options = generateOptions(req, { createdAt: 1 });
    const search = req.nextUrl.searchParams.get("search");
    const activeOnly = req.nextUrl.searchParams.get("active");

    const query: Record<string, unknown> = { deletedAt: null };
    if (activeOnly === "true") {
      query.isActive = true;
    }

    const searchConditions = generateSearchQuery(search, ["name", "description"]);
    Object.assign(query, searchConditions);

    const facilities = await Facility.paginate(query, options);
    return NextResponse.json({ status: 200, data: facilities });
  } catch (error) {
    console.error("FACILITIES GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch facilities" },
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
    const icon = String(body.icon || "Clock").trim();

    const errors = validateFacilityItem({ name, description, icon });
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { message: firstError(errors), errors },
        { status: 400 }
      );
    }

    const facility = await Facility.create({
      name,
      slug: slugify(name),
      description,
      icon,
      image: String(body.image || "").trim(),
      isActive: body.isActive !== false,
    });

    return NextResponse.json(
      { status: 201, data: facility, message: "Facility created" },
      { status: 201 }
    );
  } catch (error) {
    console.error("FACILITIES POST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to create facility" },
      { status: 500 }
    );
  }
}
