import Link from "next/link";
import QRCode from "qrcode";
import {
  FaCalendarCheck,
  FaChair,
  FaGift,
  FaHeadset,
  FaLock,
  FaUserEdit,
} from "react-icons/fa";
import FreeTrialButton from "@/components/FreeTrialButton";
import StudentQrAttendance from "@/components/dashboard/StudentQrAttendance";
import { requireCustomer } from "@/lib/auth";
import dbConnect from "@/lib/db/dbConnect";
import Booking from "@/lib/db/models/Booking";
import Contact from "@/lib/db/models/Contact";
import Customer from "@/lib/db/models/Customer";
import Locker from "@/lib/db/models/Locker";
import Notice from "@/lib/db/models/Notice";

export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const customer = await requireCustomer();
  await dbConnect();

  const [
    totalBookings,
    confirmedBookings,
    enquiries,
    activeBooking,
    notices,
    customerDoc,
    assignedLocker,
  ] = await Promise.all([
    Booking.countDocuments({
      deletedAt: null,
      $or: [{ customerId: customer.id }, { customerEmail: customer.email }],
    }),
    Booking.countDocuments({
      deletedAt: null,
      status: "confirmed",
      $or: [{ customerId: customer.id }, { customerEmail: customer.email }],
    }),
    Contact.countDocuments({
      deletedAt: null,
      email: customer.email,
    }),
    Booking.findOne({
      deletedAt: null,
      status: "confirmed",
      $or: [{ customerId: customer.id }, { customerEmail: customer.email }],
    })
      .sort({ endDate: -1 })
      .lean(),
    Notice.find({ deletedAt: null, isActive: true })
      .sort({ createdAt: -1 })
      .limit(4)
      .lean(),
    Customer.findById(customer.id).select("referralCode").lean(),
    Locker.findOne({
      deletedAt: null,
      status: "occupied",
      assignedToEmail: customer.email.toLowerCase(),
    }).lean(),
  ]);

  let referralCode = customerDoc?.referralCode || "";
  if (!referralCode) {
    referralCode = `AAI-${String(customer.id).slice(-6).toUpperCase()}`;
    await Customer.updateOne(
      { _id: customer.id },
      { $set: { referralCode } }
    ).catch(() => {});
  }

  let qrDataUrl = "";
  if (activeBooking) {
    const qrPayload = JSON.stringify({
      type: "AAI_PASS",
      bookingId: String(activeBooking._id),
      email: customer.email,
      seat: activeBooking.seatNumber || "Auto",
      shift: activeBooking.shift,
      validTill: activeBooking.endDate || "",
    });
    qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 148,
      margin: 1,
      color: { dark: "#3a0608", light: "#fffaf2" },
    }).catch(() => "");
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* Top Action Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: "12px 16px",
          background: "#ffffff",
          border: "1px solid #eadfcd",
          borderRadius: 12,
        }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: "1.18rem",
            fontWeight: 800,
            color: "#5a0b0d",
          }}
        >
          {customer.name}
        </h1>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <StudentQrAttendance />
          <Link
            href="/dashboard/bookings"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 13px",
              borderRadius: 8,
              background: "#5a0b0d",
              border: "1px solid #5a0b0d",
              color: "#ffffff",
              fontSize: "0.82rem",
              fontWeight: 600,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            <FaCalendarCheck size={12} />
            Bookings
          </Link>
          <Link
            href="/dashboard/lockers"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 12px",
              borderRadius: 8,
              background: "#faf7f2",
              border: "1px solid #e4d6c4",
              color: "#3d2c22",
              fontSize: "0.82rem",
              fontWeight: 600,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            <FaLock size={11} color="#8a5a10" />
            Lockers
          </Link>
          <Link
            href="/dashboard/profile"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 12px",
              borderRadius: 8,
              background: "#faf7f2",
              border: "1px solid #e4d6c4",
              color: "#3d2c22",
              fontSize: "0.82rem",
              fontWeight: 600,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            <FaUserEdit size={12} color="#5a0b0d" />
            Profile
          </Link>
          <Link
            href="/dashboard/support"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 12px",
              borderRadius: 8,
              background: "#faf7f2",
              border: "1px solid #e4d6c4",
              color: "#3d2c22",
              fontSize: "0.82rem",
              fontWeight: 600,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            <FaHeadset size={12} color="#15803d" />
            Support
          </Link>
          {!activeBooking && <FreeTrialButton />}
        </div>
      </div>

      {/* KPI Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
          gap: 12,
        }}
      >
        <Link href="/dashboard/bookings" className="sr-kpi" style={{ textDecoration: "none", padding: "15px 18px" }}>
          <div className="sr-kpi-top">
            <span className="sr-kpi-label">Bookings</span>
            <span className="sr-kpi-icon"><FaCalendarCheck size={14} /></span>
          </div>
          <div className="sr-kpi-value" style={{ fontSize: "1.55rem" }}>{totalBookings}</div>
        </Link>

        <Link href="/dashboard/bookings" className="sr-kpi sr-kpi--available" style={{ textDecoration: "none", padding: "15px 18px" }}>
          <div className="sr-kpi-top">
            <span className="sr-kpi-label">Active Seats</span>
            <span className="sr-kpi-icon"><FaChair size={14} /></span>
          </div>
          <div className="sr-kpi-value" style={{ fontSize: "1.55rem" }}>{confirmedBookings}</div>
        </Link>

        <Link href="/dashboard/lockers" className="sr-kpi sr-kpi--maint" style={{ textDecoration: "none", padding: "15px 18px" }}>
          <div className="sr-kpi-top">
            <span className="sr-kpi-label">Locker</span>
            <span className="sr-kpi-icon"><FaLock size={13} /></span>
          </div>
          <div className="sr-kpi-value" style={{ fontSize: "1.55rem" }}>
            {assignedLocker ? assignedLocker.lockerNumber : "—"}
          </div>
        </Link>

        <Link href="/dashboard/support" className="sr-kpi" style={{ textDecoration: "none", padding: "15px 18px" }}>
          <div className="sr-kpi-top">
            <span className="sr-kpi-label">Support</span>
            <span className="sr-kpi-icon"><FaHeadset size={14} /></span>
          </div>
          <div className="sr-kpi-value" style={{ fontSize: "1.55rem" }}>{enquiries}</div>
        </Link>
      </div>

      {/* Digital Membership Pass */}
      {activeBooking && (
        <section
          style={{
            background: "linear-gradient(135deg, #5a0b0d 0%, #3a0608 100%)",
            color: "#fffaf2",
            padding: "20px 22px",
            borderRadius: 14,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            boxShadow: "0 12px 28px rgba(58, 6, 8, 0.16)",
          }}
        >
          <div style={{ flex: "1 1 320px", display: "grid", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <span
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "#f4b51b",
                }}
              >
                Digital Membership Pass
              </span>
              <span
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  padding: "2px 9px",
                  borderRadius: 999,
                  background: "rgba(255,250,242,0.14)",
                  textTransform: "uppercase",
                }}
              >
                {activeBooking.paymentStatus || "active"}
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
                gap: 14,
              }}
            >
              <div>
                <div style={{ fontSize: "0.7rem", opacity: 0.7, letterSpacing: "0.05em" }}>SEAT</div>
                <strong style={{ fontSize: "1.2rem" }}>
                  {activeBooking.seatNumber || "Auto"}
                </strong>
                <div style={{ fontSize: "0.78rem", opacity: 0.82 }}>{activeBooking.shift}</div>
              </div>

              <div>
                <div style={{ fontSize: "0.7rem", opacity: 0.7, letterSpacing: "0.05em" }}>PLAN</div>
                <strong style={{ fontSize: "1rem" }}>{activeBooking.planName}</strong>
              </div>

              <div>
                <div style={{ fontSize: "0.7rem", opacity: 0.7, letterSpacing: "0.05em" }}>VALID TILL</div>
                <strong style={{ fontSize: "1.05rem", color: "#f4b51b" }}>
                  {activeBooking.endDate || "Active"}
                </strong>
              </div>

              {assignedLocker && (
                <div>
                  <div style={{ fontSize: "0.7rem", opacity: 0.7, letterSpacing: "0.05em" }}>LOCKER</div>
                  <strong style={{ fontSize: "1.1rem", color: "#f4b51b" }}>
                    {assignedLocker.lockerNumber}
                  </strong>
                </div>
              )}
            </div>
          </div>

          {qrDataUrl && (
            <div style={{ flexShrink: 0, textAlign: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt="Membership QR Pass"
                width={106}
                height={106}
                style={{
                  borderRadius: 10,
                  background: "#fffaf2",
                  padding: 5,
                  display: "block",
                }}
              />
            </div>
          )}
        </section>
      )}

      {/* Bottom Grid: Notices + Referral */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: notices.length > 0 ? "minmax(0, 1.5fr) minmax(0, 1fr)" : "1fr",
          gap: 16,
          alignItems: "start",
        }}
      >
        {notices.length > 0 && (
          <section className="d-card" style={{ margin: 0 }}>
            <div className="adm-card-head" style={{ marginBottom: 10 }}>
              <h2 style={{ fontSize: "0.96rem" }}>Notice Board</h2>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {notices.map((n) => (
                <div
                  key={String(n._id)}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    background: n.priority === "important" ? "#fef2f2" : "#faf7f2",
                    border: `1px solid ${n.priority === "important" ? "#fecaca" : "#eadfcd"}`,
                  }}
                >
                  <strong
                    style={{
                      fontSize: "0.88rem",
                      color: n.priority === "important" ? "#991b1b" : "#5a0b0d",
                    }}
                  >
                    {n.title}
                  </strong>
                  <p style={{ margin: "3px 0 0", fontSize: "0.82rem", color: "#5a4436" }}>
                    {n.message}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section
          className="d-card"
          style={{
            margin: 0,
            background: "linear-gradient(135deg, #fffdf9 0%, #f8f1e5 100%)",
          }}
        >
          <div className="adm-card-head" style={{ marginBottom: 10 }}>
            <h2 style={{ fontSize: "0.96rem", display: "inline-flex", alignItems: "center", gap: 7 }}>
              <FaGift size={13} color="#c89b3c" />
              Referral Code
            </h2>
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 999,
                background: "#f5ebd9",
                color: "#5a0b0d",
                border: "1px solid #e2cca2",
              }}
            >
              ₹100 Off
            </span>
          </div>
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 9,
              background: "#ffffff",
              border: "1px dashed #c89b3c",
              textAlign: "center",
              fontSize: "1.18rem",
              fontWeight: 800,
              color: "#5a0b0d",
              letterSpacing: "0.08em",
            }}
          >
            {referralCode}
          </div>
        </section>
      </div>
    </div>
  );
}
