import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Locker from "@/lib/db/models/Locker";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getAdminSession } from "@/lib/auth";

async function ensureDefaultLockers() {
  const count = await Locker.countDocuments({ deletedAt: null });
  if (count > 0) return;
  const docs = Array.from({ length: 50 }, (_, i) => ({
    lockerNumber: `L-${String(i + 1).padStart(2, "0")}`,
    assignedToName: "",
    assignedToEmail: "",
    depositAmount: 0,
    depositStatus: "none",
    status: "available",
    notes: "",
  }));
  await Locker.insertMany(docs);
}

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    await ensureDefaultLockers();
    const options = generateOptions(req, { lockerNumber: 1 });
    const search = req.nextUrl.searchParams.get("search");
    const statusParam = req.nextUrl.searchParams.get("status");
    const query: Record<string, unknown> = { deletedAt: null };
    if (
      statusParam &&
      ["available", "occupied", "maintenance"].includes(statusParam)
    ) {
      query.status = statusParam;
    }
    const searchConditions = generateSearchQuery(search, [
      "lockerNumber",
      "assignedToName",
      "assignedToEmail",
      "status",
    ]);
    if (Object.keys(searchConditions).length > 0) {
      query.$and = [searchConditions];
    }

    const [lockers, totalCount, availCount, occCount, maintCount, allNums] =
      await Promise.all([
        Locker.paginate(query, options),
        Locker.countDocuments({ deletedAt: null }),
        Locker.countDocuments({ deletedAt: null, status: "available" }),
        Locker.countDocuments({ deletedAt: null, status: "occupied" }),
        Locker.countDocuments({ deletedAt: null, status: "maintenance" }),
        Locker.find({ deletedAt: null }).select("lockerNumber").lean(),
      ]);

    let maxNum = 0;
    for (const l of allNums) {
      const m = String(l.lockerNumber || "").match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }

    return NextResponse.json({
      status: 200,
      data: lockers,
      counts: {
        total: totalCount,
        available: availCount,
        occupied: occCount,
        maintenance: maintCount,
      },
      nextSuggestion: `L-${String(maxNum + 1).padStart(2, "0")}`,
    });
  } catch (error) {
    console.error("LOCKERS GET ERROR:", error);
    return NextResponse.json({ message: "Failed to fetch lockers" }, { status: 500 });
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

    // Bulk add sequential lockers (e.g. +10 lockers)
    if (body.bulkCount) {
      const addCount = Math.min(50, Math.max(1, Number(body.bulkCount) || 1));
      const existing = await Locker.find({})
        .select("lockerNumber")
        .lean();
      let maxNum = 0;
      for (const l of existing) {
        const m = String(l.lockerNumber || "").match(/(\d+)$/);
        if (m) maxNum = Math.max(maxNum, Number(m[1]));
      }
      const docs = Array.from({ length: addCount }, (_, i) => ({
        lockerNumber: `L-${String(maxNum + i + 1).padStart(2, "0")}`,
        assignedToName: "",
        assignedToEmail: "",
        depositAmount: 0,
        depositStatus: "none",
        status: "available",
        notes: "",
      }));
      const created = await Locker.insertMany(docs);
      return NextResponse.json(
        {
          status: 201,
          data: created,
          message: `Added ${created.length} new lockers (${docs[0].lockerNumber}–${docs[docs.length - 1].lockerNumber})!`,
        },
        { status: 201 }
      );
    }

    const lockerNumber = String(body.lockerNumber || "").trim().toUpperCase();
    if (!lockerNumber) {
      return NextResponse.json({ message: "Locker number is required." }, { status: 400 });
    }
    if (!/^[A-Z0-9-]{1,15}$/.test(lockerNumber)) {
      return NextResponse.json(
        { message: "Use only letters, numbers, and hyphens (max 15 chars, e.g. L-51)." },
        { status: 400 }
      );
    }

    const existingActive = await Locker.findOne({ lockerNumber, deletedAt: null }).lean();
    if (existingActive) {
      return NextResponse.json(
        { message: `Locker ${lockerNumber} already exists.` },
        { status: 409 }
      );
    }

    const assignedToName = String(body.assignedToName || "").trim();
    const assignedToEmail = String(body.assignedToEmail || "").trim().toLowerCase();
    const depositAmount = Number(body.depositAmount ?? 0);
    if (Number.isNaN(depositAmount) || depositAmount < 0) {
      return NextResponse.json({ message: "Deposit cannot be negative." }, { status: 400 });
    }
    if (assignedToEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(assignedToEmail)) {
      return NextResponse.json({ message: "Enter a valid email address." }, { status: 400 });
    }

    const finalStatus = assignedToName ? "occupied" : body.status || "available";
    if (finalStatus === "occupied" && assignedToEmail) {
      const dupStudent = await Locker.findOne({
        deletedAt: null,
        status: "occupied",
        assignedToEmail,
      }).lean();
      if (dupStudent) {
        return NextResponse.json(
          { message: `This student already holds locker ${dupStudent.lockerNumber}.` },
          { status: 409 }
        );
      }
    }

    // If a soft-deleted locker with this exact number exists, restore it fresh
    const softDeleted = await Locker.findOne({
      lockerNumber,
      deletedAt: { $ne: null },
    });
    if (softDeleted) {
      softDeleted.deletedAt = null;
      softDeleted.assignedToName = assignedToName;
      softDeleted.assignedToEmail = assignedToEmail;
      softDeleted.depositAmount = Math.max(0, depositAmount);
      softDeleted.depositStatus =
        body.depositStatus || (depositAmount > 0 ? "paid" : "none");
      softDeleted.status = finalStatus;
      softDeleted.notes = String(body.notes || "").trim();
      await softDeleted.save();
      return NextResponse.json(
        { status: 201, data: softDeleted, message: `Locker ${lockerNumber} added.` },
        { status: 201 }
      );
    }

    const locker = await Locker.create({
      lockerNumber,
      assignedToName,
      assignedToEmail,
      depositAmount: Math.max(0, depositAmount),
      depositStatus: body.depositStatus || (depositAmount > 0 ? "paid" : "none"),
      status: finalStatus,
      notes: String(body.notes || "").trim(),
    });

    return NextResponse.json({ status: 201, data: locker, message: `Locker ${lockerNumber} added.` }, { status: 201 });
  } catch (error) {
    const e = error as { code?: number };
    if (e?.code === 11000) {
      return NextResponse.json(
        { message: "This locker number already exists." },
        { status: 409 }
      );
    }
    console.error("LOCKERS POST ERROR:", error);
    return NextResponse.json({ message: "Failed to add locker" }, { status: 500 });
  }
}
