import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Customer from "@/lib/db/models/Customer";
import generateOptions from "@/lib/helpers/generateOptions";
import generateSearchQuery from "@/lib/helpers/generateSearchQuery";
import { getAdminSession, getCustomerSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const options = generateOptions(req);
    const search = req.nextUrl.searchParams.get("search");

    const query: Record<string, unknown> = { deletedAt: null };
    const searchConditions = generateSearchQuery(search);
    Object.assign(query, searchConditions);

    const customers = await Customer.paginate(query, {
      ...options,
      select: "-password -otp -otpExpiresAt",
    } as Record<string, unknown>);

    return NextResponse.json({ status: 200, data: customers });
  } catch (error) {
    console.error("CUSTOMERS GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to fetch customers" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const update: Record<string, unknown> = {};
    if (body.name !== undefined) update.name = String(body.name).trim();
    if (body.phone !== undefined) update.phone = String(body.phone).trim();
    if (body.avatar !== undefined) update.avatar = String(body.avatar).trim();
    if (body.examTarget !== undefined) update.examTarget = String(body.examTarget).trim();
    if (body.idType !== undefined && body.idType !== "") update.idType = body.idType;
    if (body.idNumber !== undefined) update.idNumber = String(body.idNumber).trim();
    if (body.address !== undefined) update.address = String(body.address).trim();
    if (body.emergencyContact !== undefined) update.emergencyContact = String(body.emergencyContact).trim();

    const updated = await Customer.findByIdAndUpdate(
      customer.id,
      { $set: update },
      { new: true, strict: false }
    ).select("name email phone avatar examTarget idType idNumber address emergencyContact isActive");

    if (!updated) {
      return NextResponse.json({ message: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json({
      status: 200,
      data: updated,
      message: "Profile updated successfully",
    });
  } catch (error) {
    console.error("CUSTOMER PROFILE PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update profile" },
      { status: 500 }
    );
  }
}
