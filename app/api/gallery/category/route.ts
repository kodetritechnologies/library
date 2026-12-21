import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Gallery from "@/lib/db/models/Gallery";
import { getAdminSession } from "@/lib/auth";

export async function PATCH(req: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const oldCategory = String(body.oldCategory || "").trim();
    const newCategory = String(body.newCategory || "").trim();

    if (!oldCategory || !newCategory) {
      return NextResponse.json(
        { message: "Both current and new category names are required." },
        { status: 400 }
      );
    }

    if (newCategory.length < 2 || newCategory.length > 60) {
      return NextResponse.json(
        { message: "Category name must be between 2 and 60 characters." },
        { status: 400 }
      );
    }

    if (oldCategory === newCategory) {
      return NextResponse.json({
        status: 200,
        modifiedCount: 0,
        message: "Category name is unchanged.",
      });
    }

    const result = await Gallery.updateMany(
      { category: oldCategory, deletedAt: null },
      { $set: { category: newCategory } }
    );

    return NextResponse.json({
      status: 200,
      modifiedCount: result.modifiedCount,
      message: `Category renamed to "${newCategory}"!`,
    });
  } catch (error) {
    console.error("GALLERY CATEGORY PATCH ERROR:", error);
    return NextResponse.json(
      { message: "Failed to rename category" },
      { status: 500 }
    );
  }
}
