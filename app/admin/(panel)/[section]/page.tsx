import { notFound } from "next/navigation";
import Manager from "@/components/admin/Manager";
import SeatRoomManager from "@/components/admin/SeatRoomManager";
import SettingsManager from "@/components/admin/SettingsManager";
import SocialLinksManager from "@/components/admin/SocialLinksManager";
import WhatsAppSettingsManager from "@/components/admin/WhatsAppSettingsManager";
import SmtpSettingsManager from "@/components/admin/SmtpSettingsManager";
import PaymentSettingsManager from "@/components/admin/PaymentSettingsManager";
import StaffManager from "@/components/admin/StaffManager";
import GalleryManager from "@/components/admin/GalleryManager";
import CategoryManager from "@/components/admin/CategoryManager";
import LockerRoomManager from "@/components/admin/LockerRoomManager";
import AttendanceGroupedView from "@/components/admin/AttendanceGroupedView";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_ONLY_SECTIONS, SECTIONS } from "@/lib/admin-nav";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  const session = await requireAdmin();
  const { section } = await params;
  const sp = await searchParams;
  const initialCategoryType =
    sp.type === "expense" || sp.type === "gallery" || sp.type === "review"
      ? sp.type
      : "all";
  const s = SECTIONS.find((x) => x.slug === section);
  if (!s) notFound();
  if (session.role === "staff" && ADMIN_ONLY_SECTIONS.has(s.kind)) {
    return (
      <div className="d-card" style={{ padding: 24 }}>
        <h2 style={{ color: "#5a0b0d", marginTop: 0 }}>Access Restricted</h2>
        <p style={{ color: "#6e584a", margin: 0 }}>
          Staff / Receptionist accounts cannot access <strong>{s.label}</strong>. Please contact the main library admin.
        </p>
      </div>
    );
  }
  return s.kind === "seats" ? (
    <SeatRoomManager />
  ) : s.kind === "attendance" ? (
    <AttendanceGroupedView />
  ) : s.kind === "lockers" ? (
    <LockerRoomManager />
  ) : s.kind === "categories" ? (
    <CategoryManager initialType={initialCategoryType} />
  ) : s.kind === "gallery" ? (
    <GalleryManager />
  ) : s.kind === "settings" ? (
    <SettingsManager />
  ) : s.kind === "social-links" ? (
    <SocialLinksManager />
  ) : s.kind === "whatsapp-settings" ? (
    <WhatsAppSettingsManager />
  ) : s.kind === "smtp-settings" ? (
    <SmtpSettingsManager />
  ) : s.kind === "payment-settings" ? (
    <PaymentSettingsManager />
  ) : s.kind === "staff-settings" ? (
    <StaffManager />
  ) : (
    <Manager kind={s.kind} name={s.name} />
  );
}
