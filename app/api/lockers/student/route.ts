import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Locker from "@/lib/db/models/Locker";
import Contact from "@/lib/db/models/Contact";
import { getCustomerSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const myEmail = customer.email.toLowerCase();

    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get("count")) || 20));
    const statusParam = req.nextUrl.searchParams.get("status");

    const query: Record<string, unknown> = { deletedAt: null };
    if (statusParam && ["available", "occupied", "maintenance"].includes(statusParam)) {
      query.status = statusParam;
    }

    const [
      assignedDocs,
      totalFiltered,
      pageDocs,
      totalCount,
      availCount,
      occCount,
      maintCount,
      openRequests,
    ] = await Promise.all([
      Locker.find({
        deletedAt: null,
        status: "occupied",
        assignedToEmail: myEmail,
      })
        .sort({ lockerNumber: 1 })
        .lean(),
      Locker.countDocuments(query),
      Locker.find(query)
        .select("lockerNumber status assignedToEmail")
        .sort({ lockerNumber: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Locker.countDocuments({ deletedAt: null }),
      Locker.countDocuments({ deletedAt: null, status: "available" }),
      Locker.countDocuments({ deletedAt: null, status: "occupied" }),
      Locker.countDocuments({ deletedAt: null, status: "maintenance" }),
      Contact.find({
        deletedAt: null,
        email: myEmail,
        source: "support",
        status: { $in: ["new", "in_progress"] },
        subject: { $regex: /^Locker (Request|Issue)/i },
      })
        .select("subject status createdAt")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalFiltered / limit));

    // Strip personal details of other students for privacy
    const lockers = pageDocs.map((l) => {
      const isMine =
        l.status === "occupied" && (l.assignedToEmail || "").toLowerCase() === myEmail;
      return {
        _id: String(l._id),
        lockerNumber: l.lockerNumber,
        status: l.status,
        isMine,
      };
    });

    const assignedLockers = assignedDocs.map((l) => ({
      _id: String(l._id),
      lockerNumber: l.lockerNumber,
      depositAmount: l.depositAmount || 0,
      depositStatus: l.depositStatus || "none",
      status: l.status,
    }));

    return NextResponse.json({
      status: 200,
      assignedLockers,
      lockers,
      counts: {
        total: totalCount,
        available: availCount,
        occupied: occCount,
        maintenance: maintCount,
      },
      pagination: {
        total: totalFiltered,
        page,
        limit,
        totalPages,
        hasPrev: page > 1,
        hasNext: page < totalPages,
      },
      openRequests: openRequests.map((r) => ({
        _id: String(r._id),
        subject: r.subject,
        status: r.status,
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.error("STUDENT LOCKERS GET ERROR:", error);
    return NextResponse.json({ message: "Failed to load lockers" }, { status: 500 });
  }
}
