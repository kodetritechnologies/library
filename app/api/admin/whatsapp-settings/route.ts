import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Setting from "@/lib/db/models/Setting";
import { getSuperAdminSession } from "@/lib/auth";
import { firstError, validateWhatsAppSettings } from "@/lib/settings-validation";

function parseItems(items: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of items) {
    const idx = row.indexOf("=");
    if (idx > 0) out[row.slice(0, idx)] = row.slice(idx + 1);
  }
  return out;
}

export async function GET() {
  const admin = await getSuperAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  await dbConnect();
  const doc = await Setting.findOne({ slug: "whatsapp_config" }).lean();
  const map = parseItems(doc?.items || []);
  return NextResponse.json({
    status: 200,
    data: {
      isActive: map.isActive === "true",
      phoneNumberId: map.phoneNumberId || "",
      accessTokenSet: Boolean(map.accessToken),
    },
  });
}

export async function PUT(req: Request) {
  const admin = await getSuperAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  await dbConnect();
  const body = await req.json();

  const existing = await Setting.findOne({ slug: "whatsapp_config" }).lean();
  const prev = parseItems(existing?.items || []);

  const errors = validateWhatsAppSettings(
    {
      isActive: Boolean(body.isActive),
      phoneNumberId: body.phoneNumberId ?? prev.phoneNumberId,
      accessToken: body.accessToken,
    },
    { tokenAlreadySet: Boolean(prev.accessToken) }
  );
  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { message: firstError(errors), errors },
      { status: 400 }
    );
  }

  const isActive = body.isActive ? "true" : "false";
  const phoneNumberId = String(body.phoneNumberId ?? prev.phoneNumberId ?? "").trim();
  const accessToken =
    body.accessToken && String(body.accessToken).trim().length > 0
      ? String(body.accessToken).trim()
      : prev.accessToken || "";

  await Setting.findOneAndUpdate(
    { slug: "whatsapp_config" },
    {
      name: "WhatsApp Business API Config",
      slug: "whatsapp_config",
      items: [
        `isActive=${isActive}`,
        `phoneNumberId=${phoneNumberId}`,
        `accessToken=${accessToken}`,
      ],
    },
    { upsert: true, new: true }
  );

  return NextResponse.json({
    status: 200,
    message: "WhatsApp settings saved to database!",
  });
}
