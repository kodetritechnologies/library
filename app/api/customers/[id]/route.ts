import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/db/dbConnect";
import Customer from "@/lib/db/models/Customer";
import { getAdminSession } from "@/lib/auth";
import { isValidEmail } from "@/lib/settings-validation";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid customer ID" }, { status: 400 });
    }

    const customer = await Customer.findOne({ _id: id, deletedAt: null })
      .select("-password -otp -otpExpiresAt")
      .lean();

    if (!customer) {
      return NextResponse.json({ message: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json({
      status: 200,
      data: {
        ...customer,
        isActive: customer.isActive !== false,
      },
    });
  } catch (error) {
    console.error("CUSTOMER GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to load customer" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid customer ID" }, { status: 400 });
    }
    const body = await req.json();

    const update: Record<string, unknown> = {};
    const unset: Record<string, 1> = {};

    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);
    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2) {
        return NextResponse.json(
          { message: "Full name must be at least 2 characters." },
          { status: 400 }
        );
      }
      update.name = name;
    }
    if (body.email !== undefined) {
      const email = String(body.email).trim().toLowerCase();
      if (email && !isValidEmail(email)) {
        return NextResponse.json(
          { message: "Enter a valid email address." },
          { status: 400 }
        );
      }
      if (email) {
        const dup = await Customer.findOne({
          email,
          _id: { $ne: id },
          deletedAt: null,
        }).lean();
        if (dup) {
          return NextResponse.json(
            { message: "Another member already uses this email." },
            { status: 409 }
          );
        }
        update.email = email;
      }
    }
    if (body.phone !== undefined) update.phone = String(body.phone).trim();
    if (body.examTarget !== undefined) update.examTarget = String(body.examTarget).trim();
    if (body.idType !== undefined) {
      if (body.idType === "") unset.idType = 1;
      else update.idType = body.idType;
    }
    if (body.idNumber !== undefined) update.idNumber = String(body.idNumber).trim();
    if (body.address !== undefined) update.address = String(body.address).trim();
    if (body.emergencyContact !== undefined) update.emergencyContact = String(body.emergencyContact).trim();

    const mongoUpdate: Record<string, unknown> = {};
    if (Object.keys(update).length > 0) mongoUpdate.$set = update;
    if (Object.keys(unset).length > 0) mongoUpdate.$unset = unset;

    const updated = await Customer.findOneAndUpdate(
      { _id: id, deletedAt: null },
      mongoUpdate,
      { new: true }
    ).select("-password -otp -otpExpiresAt");

    if (!updated) {
      return NextResponse.json({ message: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json({
      status: 200,
      data: updated,
      message: "Member details updated successfully!",
    });
  } catch (error) {
    console.error("CUSTOMER PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to update customer" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await context.params;
    const deleted = await Customer.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json({ message: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json({ status: 200, message: "Customer deleted" });
  } catch (error) {
    console.error("CUSTOMER DELETE ERROR:", error);
    return NextResponse.json(
      { message: "Failed to delete customer" },
      { status: 500 }
    );
  }
}
