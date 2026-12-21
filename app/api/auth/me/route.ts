import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Customer from "@/lib/db/models/Customer";
import Admin from "@/lib/db/models/Admin";
import { getAdminSession, getCustomerSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const scope = req.nextUrl.searchParams.get("scope");

    if (scope === "admin") {
      const session = await getAdminSession();
      if (!session) {
        return NextResponse.json({ user: null }, { status: 200 });
      }
      await dbConnect();
      const admin = await Admin.findById(session.id).select("name email role");
      return NextResponse.json({
        user: admin
          ? {
              id: String(admin._id),
              name: admin.name,
              email: admin.email,
              role: "admin",
            }
          : null,
      });
    }

    const session = await getCustomerSession();
    if (!session) {
      return NextResponse.json({ user: null }, { status: 200 });
    }
    await dbConnect();
    const customer = await Customer.findById(session.id).select(
      "name email phone avatar examTarget idType idNumber address emergencyContact isActive"
    );
    return NextResponse.json({
      user: customer
        ? {
            id: String(customer._id),
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            avatar: customer.avatar || "",
            examTarget: customer.examTarget || "",
            idType: customer.idType || "",
            idNumber: customer.idNumber || "",
            address: customer.address || "",
            emergencyContact: customer.emergencyContact || "",
            role: "customer",
          }
        : null,
    });
  } catch (error) {
    console.error("AUTH ME ERROR:", error);
    return NextResponse.json({ user: null }, { status: 200 });
  }
}
