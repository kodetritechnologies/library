import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Setting from "@/lib/db/models/Setting";
import { getSuperAdminSession } from "@/lib/auth";
import {
  firstError,
  validateGeneralSettings,
  validateSocialLinks,
} from "@/lib/settings-validation";

const DEFAULT_SETTINGS: Record<string, string> = {
  libraryName: "Apna Abhyas Indore",
  phone: "+91 731 123 4567",
  whatsapp: "917311234567",
  email: "info@apnaabhyasindore.com",
  address: "Bhawarkua, Indore (M.P.)",
  timings: "Open 24x7",
  instagram: "https://instagram.com",
  youtube: "https://youtube.com",
  telegram: "https://t.me",
};

function itemsToObject(items: string[] = []): Record<string, string> {
  const result: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const row of items) {
    const idx = row.indexOf("=");
    if (idx > 0) {
      result[row.slice(0, idx)] = row.slice(idx + 1);
    }
  }
  return result;
}

export async function GET() {
  try {
    await dbConnect();
    const doc = await Setting.findOne({ slug: "library_info" }).lean();
    return NextResponse.json({
      status: 200,
      data: itemsToObject(doc?.items || []),
    });
  } catch (error) {
    console.error("SETTINGS GET ERROR:", error);
    return NextResponse.json(
      { message: "Failed to load settings" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const admin = await getSuperAdminSession();
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();

    const errors = {
      ...validateGeneralSettings(body, { partial: true }),
      ...validateSocialLinks(body, { partial: true }),
    };
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { message: firstError(errors), errors },
        { status: 400 }
      );
    }

    const existingDoc = await Setting.findOne({ slug: "library_info" }).lean();
    const current = itemsToObject(existingDoc?.items || []);
    const allowedKeys = Object.keys(DEFAULT_SETTINGS);
    const items: string[] = [];

    for (const key of allowedKeys) {
      const val = Object.prototype.hasOwnProperty.call(body, key)
        ? String(body[key] ?? "").trim()
        : current[key];
      items.push(`${key}=${val}`);
    }

    const updated = await Setting.findOneAndUpdate(
      { slug: "library_info" },
      { name: "Library Information", slug: "library_info", items },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({
      status: 200,
      data: itemsToObject(updated?.items || []),
      message: "Settings saved successfully!",
    });
  } catch (error) {
    console.error("SETTINGS PUT ERROR:", error);
    return NextResponse.json(
      { message: "Failed to save settings" },
      { status: 500 }
    );
  }
}
