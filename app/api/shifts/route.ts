import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Shift from "@/lib/db/models/Shift";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getAdminSession } from "@/lib/auth";

const DEFAULT_SHIFTS = [
  { name: "Morning", startTime: "06:00 AM", endTime: "02:00 PM", priceMultiplier: 1 },
  { name: "Evening", startTime: "02:00 PM", endTime: "10:00 PM", priceMultiplier: 1 },
  { name: "Night", startTime: "10:00 PM", endTime: "06:00 AM", priceMultiplier: 1.2 },
  { name: "Full Day", startTime: "06:00 AM", endTime: "10:00 PM", priceMultiplier: 1.5 },
];

async function ensureDefaultShifts() {
  const count = await Shift.countDocuments({ deletedAt: null });
  if (count > 0) return;
  for (const s of DEFAULT_SHIFTS) {
    await Shift.create({ ...s, isActive: true });
  }
}

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    await ensureDefaultShifts();
    const options = generateOptions(req);
    const search = req.nextUrl.searchParams.get("search");
    const activeOnly = req.nextUrl.searchParams.get("active");
    const admin = await getAdminSession();

    const query: Record<string, unknown> = { deletedAt: null };
    if (!admin || activeOnly === "true") query.isActive = true;
    const searchConditions = generateSearchQuery(search, ["name", "startTime", "endTime"]);
    if (Object.keys(searchConditions).length > 0) {
      query.$and = [searchConditions];
    }

    const shifts = await Shift.paginate(query, options);
    return NextResponse.json({ status: 200, data: shifts });
  } catch (error) {
    console.error("SHIFTS GET ERROR:", error);
    return NextResponse.json({ message: "Failed to fetch shifts" }, { status: 500 });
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
    const startTime = String(body.startTime || "").trim();
    const endTime = String(body.endTime || "").trim();
    if (!name || !startTime || !endTime) {
      return NextResponse.json({ message: "Name, start time, and end time are required" }, { status: 400 });
    }

    const shift = await Shift.create({
      name,
      startTime,
      endTime,
      priceMultiplier: Math.max(0, Number(body.priceMultiplier) || 1),
      isActive: true,
    });
    return NextResponse.json({ status: 201, data: shift, message: "Shift added" }, { status: 201 });
  } catch (error) {
    console.error("SHIFTS POST ERROR:", error);
    return NextResponse.json({ message: "Failed to add shift" }, { status: 500 });
  }
}
