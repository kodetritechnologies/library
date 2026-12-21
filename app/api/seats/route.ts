import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import { ensureSeeded } from "@/lib/seed";
import Seat from "@/lib/db/models/Seat";
import Booking from "@/lib/db/models/Booking";
import { getAdminSession } from "@/lib/auth";
import { getTodayIso, shiftsConflict } from "@/lib/booking-utils";

interface SeatBookingSummary {
  _id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shift: string;
  planName: string;
  startDate: string;
  endDate?: string;
  paymentStatus: string;
}

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    await ensureSeeded();

    const admin = await getAdminSession();
    const shift = req.nextUrl.searchParams.get("shift") || "";
    const room = req.nextUrl.searchParams.get("room") || "";
    const pageParam = req.nextUrl.searchParams.get("page");
    const today = getTodayIso();

    const seatQuery: Record<string, unknown> = { deletedAt: null };
    if (room && room !== "All") {
      seatQuery.room = room;
    }

    // Lightweight paginated mode for lazy-loading dropdowns / pickers
    if (pageParam !== null) {
      const page = Math.max(1, Number(pageParam) || 1);
      const limit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get("limit")) || 15));
      const search = (req.nextUrl.searchParams.get("search") || "").trim();
      const activeOnly = req.nextUrl.searchParams.get("activeOnly") === "true";

      if (activeOnly) {
        seatQuery.isActive = true;
      }
      if (search) {
        const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const rx = { $regex: escaped, $options: "i" };
        seatQuery.$or = [{ seatNumber: rx }, { room: rx }];
      }

      const [seats, total] = await Promise.all([
        Seat.find(seatQuery)
          .select("seatNumber room type isActive")
          .sort({ room: 1, seatNumber: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        Seat.countDocuments(seatQuery),
      ]);

      return NextResponse.json({
        status: 200,
        data: {
          seats: seats.map((s) => ({
            _id: String(s._id),
            seatNumber: s.seatNumber,
            room: s.room,
            type: s.type,
            isActive: s.isActive,
          })),
          page,
          limit,
          total,
          hasMore: page * limit < total,
        },
      });
    }

    const [seats, confirmedBookings, allRooms] = await Promise.all([
      Seat.find(seatQuery).sort({ room: 1, seatNumber: 1 }).lean(),
      Booking.find({
        deletedAt: null,
        status: "confirmed",
        seatNumber: { $exists: true, $ne: "" },
        $or: [
          { endDate: { $gte: today } },
          { endDate: { $exists: false } },
          { endDate: "" },
        ],
      })
        .select(
          "seatId seatNumber customerName customerEmail customerPhone shift planName startDate endDate paymentStatus"
        )
        .lean(),
      Seat.distinct("room", { deletedAt: null }),
    ]);

    const bookingsBySeat = new Map<string, SeatBookingSummary[]>();

    for (const b of confirmedBookings) {
      if (!b.seatNumber) continue;
      if (shift && shift !== "All" && !shiftsConflict(b.shift, shift)) {
        continue;
      }
      const key = b.seatNumber.toUpperCase();
      const list = bookingsBySeat.get(key) || [];
      list.push({
        _id: String(b._id),
        customerName: b.customerName,
        customerEmail: b.customerEmail,
        customerPhone: b.customerPhone || "",
        shift: b.shift,
        planName: b.planName,
        startDate: b.startDate,
        endDate: b.endDate || "",
        paymentStatus: b.paymentStatus || "pending",
      });
      bookingsBySeat.set(key, list);
    }

    const enriched = seats.map((s) => {
      const seatBookings = bookingsBySeat.get(s.seatNumber.toUpperCase()) || [];
      const occupied = seatBookings.length > 0;
      return {
        ...s,
        _id: String(s._id),
        occupied,
        // Protect student PII: never expose names/emails/phones to non-admins
        booking: admin ? seatBookings[0] || null : null,
        bookings: admin ? seatBookings : [],
        occupiedShifts: seatBookings.map((b) => b.shift),
      };
    });

    const total = enriched.length;
    const inactive = enriched.filter((s) => !s.isActive).length;
    const occupied = enriched.filter((s) => s.isActive && s.occupied).length;
    const available = enriched.filter((s) => s.isActive && !s.occupied).length;

    return NextResponse.json({
      status: 200,
      data: {
        seats: enriched,
        rooms: allRooms,
        summary: { total, occupied, available, inactive },
      },
    });
  } catch (error) {
    console.error("SEATS GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch seats" },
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
    const room = String(body.room || "Main Study Hall").trim();
    const type = body.type === "Premium" ? "Premium" : "Regular";
    const features: string[] = Array.isArray(body.features)
      ? body.features.map((f: unknown) => String(f || "").trim()).filter(Boolean)
      : String(body.features || "")
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean);

    // Bulk add mode: prefix + startNo + endNo
    if (body.mode === "bulk") {
      const prefix = String(body.prefix || "S-").trim().toUpperCase();
      const startNo = Number(body.startNo);
      const endNo = Number(body.endNo);

      if (
        Number.isNaN(startNo) ||
        Number.isNaN(endNo) ||
        startNo < 1 ||
        endNo < startNo ||
        endNo - startNo > 100
      ) {
        return NextResponse.json(
          { message: "Enter a valid range (max 100 seats at once)" },
          { status: 400 }
        );
      }

      const toCreate = [];
      for (let i = startNo; i <= endNo; i++) {
        const seatNumber = `${prefix}${String(i).padStart(2, "0")}`;
        const exists = await Seat.findOne({ seatNumber, deletedAt: null }).lean();
        if (!exists) {
          toCreate.push({ seatNumber, room, type, features, isActive: true });
        }
      }

      if (toCreate.length === 0) {
        return NextResponse.json(
          { message: "All seats in this range already exist" },
          { status: 409 }
        );
      }

      const created = await Seat.insertMany(toCreate);
      return NextResponse.json(
        {
          status: 201,
          data: created,
          message: `${created.length} seats added to ${room}`,
        },
        { status: 201 }
      );
    }

    // Single seat add
    const seatNumber = String(body.seatNumber || "").trim().toUpperCase();
    if (!seatNumber) {
      return NextResponse.json(
        { message: "Seat number is required" },
        { status: 400 }
      );
    }

    const exists = await Seat.findOne({ seatNumber, deletedAt: null }).lean();
    if (exists) {
      return NextResponse.json(
        { message: `Seat ${seatNumber} already exists` },
        { status: 409 }
      );
    }

    const seat = await Seat.create({
      seatNumber,
      room,
      type,
      features,
      isActive: true,
    });

    return NextResponse.json(
      { status: 201, data: seat, message: `Seat ${seatNumber} added` },
      { status: 201 }
    );
  } catch (error) {
    console.error("SEATS POST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to add seat" },
      { status: 500 }
    );
  }
}
