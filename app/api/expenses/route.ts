import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Expense from "@/lib/db/models/Expense";
import Setting from "@/lib/db/models/Setting";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getSuperAdminSession } from "@/lib/auth";
import { getTodayIso } from "@/lib/booking-utils";

function parseSettingMap(items: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of items) {
    const idx = row.indexOf("=");
    if (idx > 0) {
      out[row.slice(0, idx)] = row.slice(idx + 1);
    }
  }
  return out;
}

export async function GET(req: NextRequest) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const all = req.nextUrl.searchParams.get("all") === "true";
    const options = generateOptions(req);
    const search = req.nextUrl.searchParams.get("search");
    const category = req.nextUrl.searchParams.get("category");
    const from = (req.nextUrl.searchParams.get("from") || "").trim();
    const to = (req.nextUrl.searchParams.get("to") || "").trim();

    const query: Record<string, unknown> = { deletedAt: null };
    if (category) query.category = category;
    if (from || to) {
      const dateFilter: Record<string, string> = {};
      if (from) dateFilter.$gte = from;
      if (to) dateFilter.$lte = to;
      query.date = dateFilter;
    }

    const searchConditions = generateSearchQuery(search, [
      "title",
      "category",
      "note",
      "paymentMode",
    ]);
    if (Object.keys(searchConditions).length > 0) {
      query.$and = [searchConditions];
    }

    if (all) {
      const [docs, settingDoc] = await Promise.all([
        Expense.find(query).sort({ date: 1, createdAt: 1 }).lean(),
        Setting.findOne({ slug: "library_info" }).lean(),
      ]);
      const info = parseSettingMap(settingDoc?.items || []);
      return NextResponse.json({
        status: 200,
        data: {
          data: docs,
          totalData: docs.length,
          library: {
            libraryName: info.libraryName || "Apna Abhyas Indore",
            address: info.address || "Bhawarkua, Indore (M.P.)",
            phone: info.phone || "+91 731 123 4567",
            email: info.email || "info@apnaabhyasindore.com",
          },
        },
      });
    }

    const expenses = await Expense.paginate(query, options);
    return NextResponse.json({ status: 200, data: expenses });
  } catch (error) {
    console.error("EXPENSES GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch expenses" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const title = String(body.title || "").trim();
    const amount = Math.max(0, Number(body.amount) || 0);

    if (!title || amount <= 0) {
      return NextResponse.json(
        { message: "Title and positive amount are required" },
        { status: 400 }
      );
    }

    const expense = await Expense.create({
      title,
      category: String(body.category || "Other").trim() || "Other",
      amount,
      date: String(body.date || getTodayIso()).trim(),
      paymentMode: body.paymentMode || "Cash",
      note: body.note ? String(body.note).trim() : undefined,
    });

    return NextResponse.json(
      { status: 201, data: expense, message: "Expense added successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("EXPENSES POST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to add expense" },
      { status: 500 }
    );
  }
}
