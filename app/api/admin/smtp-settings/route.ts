import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/dbConnect";
import Setting from "@/lib/db/models/Setting";
import { getSuperAdminSession } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import {
  firstError,
  isValidEmail,
  validateSmtpSettings,
} from "@/lib/settings-validation";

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
  const doc = await Setting.findOne({ slug: "smtp_config" }).lean();
  const map = parseItems(doc?.items || []);
  return NextResponse.json({
    status: 200,
    data: {
      isActive: map.isActive === "true",
      host: map.host || "",
      port: map.port || "587",
      secure: map.secure === "true",
      user: map.user || "",
      passSet: Boolean(map.pass),
      fromName: map.fromName || "Apna Abhyas Indore",
      fromEmail: map.fromEmail || "",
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

  const existing = await Setting.findOne({ slug: "smtp_config" }).lean();
  const prev = parseItems(existing?.items || []);

  const errors = validateSmtpSettings(
    {
      isActive: Boolean(body.isActive),
      host: body.host ?? prev.host,
      port: body.port ?? prev.port ?? "587",
      user: body.user ?? prev.user,
      pass: body.pass,
      fromName: body.fromName ?? prev.fromName,
      fromEmail: body.fromEmail ?? prev.fromEmail,
    },
    { passAlreadySet: Boolean(prev.pass) }
  );
  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { message: firstError(errors), errors },
      { status: 400 }
    );
  }

  const isActive = body.isActive ? "true" : "false";
  const host = String(body.host ?? prev.host ?? "").trim();
  const port = String(body.port ?? prev.port ?? "587").trim();
  const secure = body.secure ? "true" : "false";
  const user = String(body.user ?? prev.user ?? "").trim();
  const pass =
    body.pass && String(body.pass).trim().length > 0
      ? String(body.pass).trim()
      : prev.pass || "";
  const fromName = String(body.fromName ?? prev.fromName ?? "Apna Abhyas Indore").trim();
  const fromEmail = String(body.fromEmail ?? prev.fromEmail ?? user).trim();

  await Setting.findOneAndUpdate(
    { slug: "smtp_config" },
    {
      name: "SMTP Email Settings",
      slug: "smtp_config",
      items: [
        `isActive=${isActive}`,
        `host=${host}`,
        `port=${port}`,
        `secure=${secure}`,
        `user=${user}`,
        `pass=${pass}`,
        `fromName=${fromName}`,
        `fromEmail=${fromEmail}`,
      ],
    },
    { upsert: true, new: true }
  );

  return NextResponse.json({
    status: 200,
    message: "SMTP settings saved to database!",
  });
}

export async function POST(req: Request) {
  const admin = await getSuperAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const to = String(body.to || admin.email || "").trim();
  if (!to || !isValidEmail(to)) {
    return NextResponse.json(
      { message: "Please provide a valid test recipient email address." },
      { status: 400 }
    );
  }

  const result = await sendEmail({
    to,
    subject: "SMTP Test — Apna Abhyas Indore",
    text: "This is a test email from your Apna Abhyas Indore Admin Panel. Your SMTP configuration is working properly!",
  });

  if (!result.sent) {
    return NextResponse.json(
      {
        message:
          result.provider === "not-configured"
            ? "SMTP is disabled or incomplete. Enable it and save host, user, and password first."
            : `Failed to send test email: ${result.error || "Unknown error"}`,
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    status: 200,
    message: `Test email sent successfully to ${to}!`,
  });
}
