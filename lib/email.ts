import nodemailer from "nodemailer";
import dbConnect from "./db/dbConnect";
import Setting from "./db/models/Setting";

export interface SmtpConfig {
  isActive: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
}

export interface EmailSendResult {
  sent: boolean;
  provider: "smtp" | "not-configured";
  error?: string;
}

function parseItems(items: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of items) {
    const idx = row.indexOf("=");
    if (idx > 0) out[row.slice(0, idx)] = row.slice(idx + 1);
  }
  return out;
}

export async function getSmtpConfig(): Promise<SmtpConfig> {
  let map: Record<string, string> = {};
  try {
    await dbConnect();
    const doc = await Setting.findOne({ slug: "smtp_config" }).lean();
    map = parseItems(doc?.items || []);
  } catch {
    // Fall through to env variables if DB is temporarily unavailable
  }

  const dbActive = map.isActive === "true";
  const host = (dbActive ? map.host : "") || process.env.SMTP_HOST || "";
  const port = Number((dbActive ? map.port : "") || process.env.SMTP_PORT || 587) || 587;
  const secure =
    dbActive && map.secure !== undefined
      ? map.secure === "true"
      : process.env.SMTP_SECURE === "true" || port === 465;
  const user = (dbActive ? map.user : "") || process.env.SMTP_USER || "";
  const pass = (dbActive ? map.pass : "") || process.env.SMTP_PASS || "";
  const fromName =
    map.fromName || process.env.SMTP_FROM_NAME || "Apna Abhyas Indore";
  const fromEmail =
    map.fromEmail || process.env.SMTP_FROM_EMAIL || user || "";

  return {
    isActive: Boolean(host && user && pass),
    host,
    port,
    secure,
    user,
    pass,
    fromName,
    fromEmail,
  };
}

/**
 * Sends an email using SMTP credentials stored in Admin Settings (MongoDB `smtp_config`)
 * with fallback to environment variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`).
 */
export async function sendEmail(options: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<EmailSendResult> {
  const cfg = await getSmtpConfig();
  if (!cfg.isActive || !options.to) {
    return { sent: false, provider: "not-configured" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });

    const from = cfg.fromEmail
      ? `"${cfg.fromName.replace(/"/g, "")}" <${cfg.fromEmail}>`
      : cfg.user;

    await transporter.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html || `<p>${options.text.replace(/\n/g, "<br/>")}</p>`,
    });

    return { sent: true, provider: "smtp" };
  } catch (err) {
    return {
      sent: false,
      provider: "smtp",
      error: err instanceof Error ? err.message : "SMTP send error",
    };
  }
}
