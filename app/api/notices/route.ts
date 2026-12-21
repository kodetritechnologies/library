import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Notice from "@/lib/db/models/Notice";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getAdminSession } from "@/lib/auth";
import { firstError, validateNoticeItem } from "@/lib/settings-validation";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const admin = await getAdminSession();
    const options = generateOptions(req);
    const search = req.nextUrl.searchParams.get("search");
    const query: Record<string, unknown> = { deletedAt: null };
    if (!admin) query.isActive = true;
    const searchConditions = generateSearchQuery(search, ["title", "message"]);
    if (Object.keys(searchConditions).length > 0) {
      query.$and = [searchConditions];
    }
    const notices = await Notice.paginate(query, options);
    return NextResponse.json({ status: 200, data: notices });
  } catch (error) {
    console.error("NOTICES GET ERROR:", error);
    return NextResponse.json({ message: "Failed to fetch notices" }, { status: 500 });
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
    const title = String(body.title || "").trim();
    const message = String(body.message || "").trim();
    const errors = validateNoticeItem({ title, message });
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { message: firstError(errors), errors },
        { status: 400 }
      );
    }
    const notice = await Notice.create({
      title,
      message,
      priority: body.priority === "important" ? "important" : "normal",
      isActive: true,
    });
    return NextResponse.json({ status: 201, data: notice, message: "Notice published" }, { status: 201 });
  } catch (error) {
    console.error("NOTICES POST ERROR:", error);
    return NextResponse.json({ message: "Failed to create notice" }, { status: 500 });
  }
}
