import Link from "next/link";
import { notFound } from "next/navigation";
import dbConnect from "@/lib/db/dbConnect";
import Booking from "@/lib/db/models/Booking";
import Setting from "@/lib/db/models/Setting";
import { requireCustomer } from "@/lib/auth";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

function parseItems(items: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of items) {
    const idx = row.indexOf("=");
    if (idx > 0) out[row.slice(0, idx)] = row.slice(idx + 1);
  }
  return out;
}

export default async function StudentReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const customer = await requireCustomer();
  await dbConnect();
  const { id } = await params;

  const booking = await Booking.findOne({
    _id: id,
    deletedAt: null,
    $or: [{ customerId: customer.id }, { customerEmail: customer.email }],
  }).lean();

  if (!booking) notFound();

  const settingDoc = await Setting.findOne({ slug: "library_info" }).lean();
  const info = parseItems(settingDoc?.items || []);
  const libraryName = info.libraryName || "Apna Abhyas Indore";
  const address = info.address || "Bhawarkua, Indore (M.P.)";
  const phone = info.phone || "+91 731 123 4567";

  const payable = Math.max(0, (booking.planPrice || 0) - (booking.discount || 0));

  return (
    <div style={{ minHeight: "75vh", padding: "24px 0" }}>
      <style>{`@media print { .no-print { display: none !important; } }`}</style>

      <div className="no-print" style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <Link href="/dashboard/bookings" className="btn sm ghost">
          ← Back to Bookings
        </Link>
        <PrintButton />
      </div>

      <article
        style={{
          maxWidth: 700,
          margin: "0 auto",
          background: "#fff",
          border: "1px solid #eadfcd",
          borderRadius: 12,
          padding: 32,
          color: "#2b1d16",
        }}
      >
        <header style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #5a0b0d", paddingBottom: 14, marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, color: "#5a0b0d", fontSize: "1.45rem" }}>{libraryName}</h1>
            <p style={{ margin: "4px 0 0", fontSize: "0.88rem", color: "#6b5344" }}>{address} • {phone}</p>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#7c6252" }}>MEMBERSHIP RECEIPT</div>
            <div style={{ fontWeight: 700, color: "#5a0b0d" }}>#{String(booking._id).slice(-8).toUpperCase()}</div>
            <div style={{ fontSize: "0.84rem", color: "#6b5344" }}>{booking.startDate}</div>
          </div>
        </header>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, background: "#faf7f2", padding: 14, borderRadius: 8, marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: "0.75rem", color: "#7c6252" }}>STUDENT</div>
            <strong>{booking.customerName}</strong>
            <div style={{ fontSize: "0.85rem" }}>{booking.customerEmail}</div>
            {booking.customerPhone && <div style={{ fontSize: "0.85rem" }}>{booking.customerPhone}</div>}
          </div>
          <div>
            <div style={{ fontSize: "0.75rem", color: "#7c6252" }}>SEAT &amp; VALIDITY</div>
            <div><strong>Seat:</strong> {booking.seatNumber || "Auto"} ({booking.shift})</div>
            <div><strong>Valid:</strong> {booking.startDate} → {booking.endDate || "Active"}</div>
            <div><strong>Mode:</strong> {booking.paymentMode || "Online"}</div>
          </div>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 18 }}>
          <tbody>
            <tr style={{ borderBottom: "1px solid #eadfcd" }}>
              <td style={{ padding: "10px 0" }}>Plan Fee ({booking.planName})</td>
              <td style={{ padding: "10px 0", textAlign: "right" }}>₹{Number(booking.planPrice || 0).toLocaleString("en-IN")}</td>
            </tr>
            {Number(booking.discount || 0) > 0 && (
              <tr style={{ borderBottom: "1px solid #eadfcd" }}>
                <td style={{ padding: "10px 0" }}>Discount</td>
                <td style={{ padding: "10px 0", textAlign: "right", color: "#166534" }}>- ₹{Number(booking.discount).toLocaleString("en-IN")}</td>
              </tr>
            )}
            <tr style={{ borderBottom: "1px solid #eadfcd" }}>
              <td style={{ padding: "10px 0" }}><strong>Total Payable</strong></td>
              <td style={{ padding: "10px 0", textAlign: "right" }}><strong>₹{payable.toLocaleString("en-IN")}</strong></td>
            </tr>
            <tr>
              <td style={{ padding: "10px 0" }}><strong>Amount Paid ({booking.paymentStatus || "pending"})</strong></td>
              <td style={{ padding: "10px 0", textAlign: "right", color: "#5a0b0d" }}><strong>₹{Number(booking.amountPaid || 0).toLocaleString("en-IN")}</strong></td>
            </tr>
          </tbody>
        </table>

        {booking.razorpayPaymentId && (
          <p style={{ fontSize: "0.84rem", color: "#6b5344" }}>
            Transaction Ref: <code>{booking.razorpayPaymentId}</code>
          </p>
        )}
      </article>
    </div>
  );
}
