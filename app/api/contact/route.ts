import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Contact from "@/lib/db/models/Contact";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    const customer = admin ? null : await getCustomerSession();

    if (!admin && !customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const options = generateOptions(req);
    const search = req.nextUrl.searchParams.get("search");
    const status = req.nextUrl.searchParams.get("status");

    const query: Record<string, unknown> = { deletedAt: null };
    if (!admin && customer) {
      query.email = customer.email;
    }
    if (status) {
      query.status = status;
    }

    const searchConditions = generateSearchQuery(search, ["subject", "message"]);
    Object.assign(query, searchConditions);

    const contacts = await Contact.paginate(query, options);
    return NextResponse.json({ status: 200, data: contacts });
  } catch (error) {
    console.error("CONTACT GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch enquiries" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`contact:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: "Too many enquiries sent. Please wait a minute." },
        { status: 429 }
      );
    }
    await dbConnect();
    const customer = await getCustomerSession();
    const body = await req.json();

    const name = String(body.name || customer?.name || "").trim();
    const email = String(body.email || customer?.email || "")
      .trim()
      .toLowerCase();
    const phone = String(body.phone || "").trim();
    const subject = String(body.subject || "General Enquiry").trim();
    const message = String(body.message || "").trim();
    const source = body.source === "support" ? "support" : "contact";

    if (!name || !email || !message) {
      return NextResponse.json(
        { message: "Name, email, and message are required" },
        { status: 400 }
      );
    }

    const contact = await Contact.create({
      name,
      email,
      phone,
      subject,
      message,
      source,
      customerId: customer?.id,
      status: "new",
    });

    return NextResponse.json(
      {
        status: 201,
        data: contact,
        message: "Enquiry submitted successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("CONTACT POST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to submit enquiry" },
      { status: 500 }
    );
  }
}
