import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import dbConnect from "@/lib/db/dbConnect";
import FileModel from "@/lib/db/models/File";
import { getAdminSession, getCustomerSession } from "@/lib/auth";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  try {
    const [admin, customer] = await Promise.all([
      getAdminSession(),
      getCustomerSession(),
    ]);
    if (!admin && !customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Please select an image file to upload." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { message: "Only JPG, PNG, WebP, or GIF images are allowed." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { message: "Image size must be between 1 byte and 5 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const uploadDir = path.join(process.cwd(), "app", "uploads");
    await mkdir(uploadDir, { recursive: true });
    const fullPath = path.join(uploadDir, safeName);
    await writeFile(fullPath, buffer);

    const url = `/api/uploads/${safeName}`;

    await dbConnect();
    const saved = await FileModel.create({
      originalName: file.name || safeName,
      fileName: safeName,
      url,
      path: fullPath,
      mimeType: file.type,
      extension: ext,
      size: file.size,
      alt: String(formData.get("alt") || "").trim() || undefined,
    });

    return NextResponse.json({
      status: 201,
      message: "Image uploaded successfully!",
      url,
      fileName: safeName,
      id: String(saved._id),
    });
  } catch (error) {
    console.error("UPLOAD ERROR:", error);
    return NextResponse.json(
      { message: "Failed to upload image." },
      { status: 500 }
    );
  }
}
