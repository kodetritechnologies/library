import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Locker from "@/lib/db/models/Locker";
import Contact from "@/lib/db/models/Contact";
import Customer from "@/lib/db/models/Customer";
import { getCustomerSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`locker-req:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { message: "Too many requests. Please wait a minute." },
        { status: 429 }
      );
    }

    const session = await getCustomerSession();
    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const type = body.type === "issue" ? "issue" : "request";
    const lockerNumber = String(body.lockerNumber || "").trim().toUpperCase();
    const note = String(body.message || "").trim();
    const issueReason = String(body.reason || "Lost Key").trim();

    if (!lockerNumber) {
      return NextResponse.json({ message: "Locker number is required." }, { status: 400 });
    }

    const locker = await Locker.findOne({ lockerNumber, deletedAt: null }).lean();
    if (!locker) {
      return NextResponse.json({ message: "Locker not found." }, { status: 404 });
    }

    const customer = await Customer.findById(session.id)
      .select("name email phone")
      .lean();
    const email = (customer?.email || session.email).toLowerCase();
    const name = customer?.name || session.name || "Student";
    const phone = customer?.phone || "";

    if (type === "request") {
      if (locker.status !== "available") {
        return NextResponse.json(
          { message: `Locker ${lockerNumber} is no longer available.` },
          { status: 409 }
        );
      }

      const alreadyAssigned = await Locker.findOne({
        deletedAt: null,
        status: "occupied",
        assignedToEmail: email,
      }).lean();
      if (alreadyAssigned) {
        return NextResponse.json(
          { message: `You already have locker ${alreadyAssigned.lockerNumber} assigned.` },
          { status: 409 }
        );
      }

      const subject = `Locker Request: ${lockerNumber}`;
      const existingReq = await Contact.findOne({
        deletedAt: null,
        email,
        subject,
        status: { $in: ["new", "in_progress"] },
      }).lean();
      if (existingReq) {
        return NextResponse.json(
          { message: `You already have a pending request for locker ${lockerNumber}.` },
          { status: 409 }
        );
      }

      await Contact.create({
        name,
        email,
        phone,
        subject,
        message: note || `Student requested locker ${lockerNumber}.`,
        source: "support",
        customerId: session.id,
        status: "new",
      });

      return NextResponse.json(
        {
          status: 201,
          message: `Request sent for locker ${lockerNumber}! Reception will confirm soon.`,
        },
        { status: 201 }
      );
    }

    // Issue report (Lost Key / Maintenance) on student's own assigned locker
    const isOwner =
      locker.status === "occupied" && (locker.assignedToEmail || "").toLowerCase() === email;
    if (!isOwner) {
      return NextResponse.json(
        { message: "You can only report issues for your own assigned locker." },
        { status: 403 }
      );
    }
    if (note.length < 5) {
      return NextResponse.json(
        { message: "Please describe the issue (at least 5 characters)." },
        { status: 400 }
      );
    }

    const subject = `Locker Issue (${lockerNumber}): ${issueReason}`;
    await Contact.create({
      name,
      email,
      phone,
      subject,
      message: note,
      source: "support",
      customerId: session.id,
      status: "new",
    });

    return NextResponse.json(
      {
        status: 201,
        message: `Issue reported for locker ${lockerNumber}. Our team will assist you shortly.`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("STUDENT LOCKER REQUEST ERROR:", error);
    return NextResponse.json(
      { message: "Failed to submit locker request." },
      { status: 500 }
    );
  }
}
