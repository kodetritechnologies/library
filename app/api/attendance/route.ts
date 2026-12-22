import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Attendance from "@/lib/db/models/Attendance";
import Booking from "@/lib/db/models/Booking";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { getTodayIso } from "@/lib/booking-utils";

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    const customer = admin ? null : await getCustomerSession();
    if (!admin && !customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const lookup = req.nextUrl.searchParams.get("lookup") === "true";

    // Lightweight QR scan lookup — checks today's open session & membership status without writing
    if (lookup) {
      const targetEmail = admin
        ? (req.nextUrl.searchParams.get("customerEmail") || "").trim().toLowerCase()
        : (customer?.email || "").trim().toLowerCase();

      if (!targetEmail) {
        return NextResponse.json(
          { message: "Student email is required" },
          { status: 400 }
        );
      }

      const today = getTodayIso();
      const [booking, openSession, todayCount] = await Promise.all([
        Booking.findOne({
          deletedAt: null,
          status: "confirmed",
          customerEmail: targetEmail,
        })
          .sort({ endDate: -1 })
          .lean(),
        Attendance.findOne({
          deletedAt: null,
          customerEmail: targetEmail,
          date: today,
          $or: [
            { checkOutTime: { $exists: false } },
            { checkOutTime: "" },
            { checkOutTime: null },
          ],
        })
          .sort({ createdAt: -1 })
          .lean(),
        Attendance.countDocuments({
          deletedAt: null,
          customerEmail: targetEmail,
          date: today,
        }),
      ]);

      const isExpired = Boolean(
        booking && booking.endDate && booking.endDate < today
      );

      return NextResponse.json({
        status: 200,
        data: {
          customerEmail: targetEmail,
          customerName:
            openSession?.customerName ||
            booking?.customerName ||
            customer?.name ||
            targetEmail,
          seatNumber: openSession?.seatNumber || booking?.seatNumber || "",
          isExpired,
          endDate: booking?.endDate || "",
          hasBooking: Boolean(booking),
          todayCount,
          openSession: openSession
            ? {
                _id: String(openSession._id),
                checkInTime: openSession.checkInTime,
                date: openSession.date,
              }
            : null,
        },
      });
    }

    const grouped = req.nextUrl.searchParams.get("grouped") === "true";
    const filterEmail = (req.nextUrl.searchParams.get("customerEmail") || "")
      .trim()
      .toLowerCase();

    // Admin grouped mode: 1 row per unique student with summary stats
    if (grouped) {
      if (!admin) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
      }
      const search = (req.nextUrl.searchParams.get("search") || "").trim();
      const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
      const count = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get("count")) || 10));
      const today = getTodayIso();

      const match: Record<string, unknown> = { deletedAt: null };
      if (search) {
        const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const rx = { $regex: escaped, $options: "i" };
        match.$or = [{ customerName: rx }, { customerEmail: rx }, { seatNumber: rx }];
      }

      const [groupedRows, totalAgg] = await Promise.all([
        Attendance.aggregate([
          { $match: match },
          { $sort: { date: -1, createdAt: -1 } },
          {
            $group: {
              _id: "$customerEmail",
              customerEmail: { $first: "$customerEmail" },
              customerName: { $first: "$customerName" },
              seatNumber: { $first: "$seatNumber" },
              lastDate: { $first: "$date" },
              lastCheckIn: { $first: "$checkInTime" },
              lastCheckOut: { $first: "$checkOutTime" },
              lastStatus: { $first: "$status" },
              totalEntries: { $sum: 1 },
              uniqueDates: { $addToSet: "$date" },
              todayEntries: {
                $sum: { $cond: [{ $eq: ["$date", today] }, 1, 0] },
              },
              openToday: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ["$date", today] },
                        {
                          $or: [
                            { $eq: [{ $ifNull: ["$checkOutTime", ""] }, ""] },
                          ],
                        },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              alertToday: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ["$date", today] },
                        { $eq: ["$status", "expired_alert"] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              latestAt: { $max: "$createdAt" },
            },
          },
          { $sort: { latestAt: -1 } },
          { $skip: (page - 1) * count },
          { $limit: count },
        ]),
        Attendance.aggregate([
          { $match: match },
          { $group: { _id: "$customerEmail" } },
          { $count: "total" },
        ]),
      ]);

      const totalData = Number(totalAgg[0]?.total || 0);
      const totalPages = Math.max(1, Math.ceil(totalData / count));

      return NextResponse.json({
        status: 200,
        data: {
          data: groupedRows.map((g) => ({
            _id: String(g._id),
            customerEmail: g.customerEmail,
            customerName: g.customerName,
            seatNumber: g.seatNumber || "",
            lastDate: g.lastDate || "",
            lastCheckIn: g.lastCheckIn || "",
            lastCheckOut: g.lastCheckOut || "",
            lastStatus: g.lastStatus || "present",
            totalEntries: Number(g.totalEntries || 0),
            totalDays: Array.isArray(g.uniqueDates) ? g.uniqueDates.length : 0,
            todayEntries: Number(g.todayEntries || 0),
            openToday: Number(g.openToday || 0) > 0,
            alertToday: Number(g.alertToday || 0) > 0,
          })),
          page,
          totalPages,
          totalData,
        },
      });
    }

    const options = generateOptions(req);
    const search = req.nextUrl.searchParams.get("search");
    const date = req.nextUrl.searchParams.get("date");

    const query: Record<string, unknown> = { deletedAt: null };
    if (!admin && customer) {
      query.customerEmail = customer.email;
    } else if (admin && filterEmail) {
      query.customerEmail = filterEmail;
    }
    if (date) query.date = date;

    const searchConditions = generateSearchQuery(search, [
      "customerName",
      "customerEmail",
      "seatNumber",
      "status",
    ]);
    if (Object.keys(searchConditions).length > 0) {
      query.$and = [searchConditions];
    }

    const records = await Attendance.paginate(query, options);
    return NextResponse.json({ status: 200, data: records });
  } catch (error) {
    console.error("ATTENDANCE GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch attendance" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getAdminSession();
    const customer = admin ? null : await getCustomerSession();
    if (!admin && !customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const identifier = admin
      ? String(body.customerEmail || body.identifier || "").trim().toLowerCase()
      : String(customer?.email || "").trim().toLowerCase();
    const manualName = admin
      ? String(body.customerName || "").trim()
      : String(customer?.name || "").trim();

    if (!identifier && !manualName) {
      return NextResponse.json(
        { message: "Student email or name is required" },
        { status: 400 }
      );
    }

    const today = getTodayIso();

    // Prevent duplicate open check-in for the same student on the same day
    if (identifier) {
      const existingOpen = await Attendance.findOne({
        deletedAt: null,
        customerEmail: identifier,
        date: today,
        $or: [
          { checkOutTime: { $exists: false } },
          { checkOutTime: "" },
          { checkOutTime: null },
        ],
      })
        .select("checkInTime")
        .lean();

      if (existingOpen) {
        return NextResponse.json(
          {
            message: `Already checked in today at ${existingOpen.checkInTime}. Please check out first.`,
          },
          { status: 409 }
        );
      }
    }

    const nowTime = new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    // Check active confirmed booking to flag expired memberships
    const booking = identifier
      ? await Booking.findOne({
          deletedAt: null,
          status: "confirmed",
          customerEmail: identifier,
        })
          .sort({ endDate: -1 })
          .lean()
      : null;

    const isExpired = Boolean(
      booking && booking.endDate && booking.endDate < today
    );

    const record = await Attendance.create({
      customerId: booking?.customerId,
      customerName: manualName || booking?.customerName || identifier,
      customerEmail: identifier || "walkin@library.local",
      seatNumber: String(body.seatNumber || booking?.seatNumber || "").trim().toUpperCase(),
      date: today,
      checkInTime: nowTime,
      status: isExpired ? "expired_alert" : "present",
      note: isExpired
        ? `Membership expired on ${booking?.endDate}`
        : String(body.note || "").trim(),
    });

    return NextResponse.json(
      {
        status: 201,
        data: record,
        message: isExpired
          ? `ALERT: Membership expired on ${booking?.endDate}! Logged check-in.`
          : `Checked in at ${nowTime}`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("ATTENDANCE POST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to record check-in" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await getAdminSession();
    const customer = admin ? null : await getCustomerSession();
    if (!admin && !customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const body = await req.json();
    const nowTime = new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    const filter: Record<string, unknown> = { _id: body.id, deletedAt: null };
    if (!admin && customer) {
      filter.customerEmail = customer.email;
    }
    const updated = await Attendance.findOneAndUpdate(
      filter,
      { checkOutTime: nowTime },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ message: "Record not found" }, { status: 404 });
    }
    return NextResponse.json({ status: 200, data: updated, message: `Checked out at ${nowTime}` });
  } catch (error) {
    console.error("ATTENDANCE PATCH ERROR:", error);
    return NextResponse.json({ message: "Failed to check out" }, { status: 500 });
  }
}
