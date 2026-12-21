import Link from "next/link";
import {
  FaArrowRight,
  FaCalendarPlus,
  FaChair,
  FaExternalLinkAlt,
  FaMoneyBillWave,
  FaReceipt,
  FaWallet,
} from "react-icons/fa";
import { Badge, Table } from "@/components/ui";
import RemindersButton from "@/components/admin/RemindersButton";
import { requireAdmin } from "@/lib/auth";
import { repo } from "@/lib/repo";
import dbConnect from "@/lib/db/dbConnect";
import Booking from "@/lib/db/models/Booking";
import Contact from "@/lib/db/models/Contact";
import Payment from "@/lib/db/models/Payment";
import Expense from "@/lib/db/models/Expense";
import { computeEndDate, getTodayIso } from "@/lib/booking-utils";

export const dynamic = "force-dynamic";

function formatShortMonth(ym: string): string {
  if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
  });
}

function formatCompactMoney(val: number): string {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`;
  return `₹${val}`;
}

export default async function Page() {
  const session = await requireAdmin();
  const isStaff = session.role === "staff";
  await dbConnect();

  const today = getTodayIso();
  const in3Days = computeEndDate(today, 4);

  const [
    customers,
    newEnq,
    newBook,
    pending,
    totalSeats,
    activeSeatBookings,
    expiringSoonCount,
    expiredCount,
    dueBookings,
    paymentsAgg,
    expensesAgg,
    recentBookings,
    recentEnquiries,
    shiftAgg,
    monthlyPaymentsAgg,
    monthlyExpensesAgg,
  ] = await Promise.all([
    repo.count("customers"),
    repo.count("enquiries", { status: "new" }),
    repo.count("bookings", { status: "new" }),
    repo.count("reviews", { status: "pending" }),
    repo.count("seats", { isActive: true }),
    Booking.distinct("seatNumber", {
      deletedAt: null,
      status: "confirmed",
      seatNumber: { $exists: true, $ne: "" },
      $or: [
        { endDate: { $gte: today } },
        { endDate: { $exists: false } },
        { endDate: "" },
      ],
    }),
    Booking.countDocuments({
      deletedAt: null,
      status: "confirmed",
      endDate: { $gte: today, $lte: in3Days },
    }),
    Booking.countDocuments({
      deletedAt: null,
      status: "confirmed",
      endDate: { $exists: true, $ne: "", $lt: today },
    }),
    Booking.find({
      deletedAt: null,
      status: "confirmed",
      paymentStatus: { $in: ["pending", "partial"] },
    })
      .select("planPrice discount amountPaid")
      .lean(),
    Payment.aggregate([
      { $match: { deletedAt: null, status: { $ne: "refunded" } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Expense.aggregate([
      { $match: { deletedAt: null } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Booking.find({ deletedAt: null })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Contact.find({ deletedAt: null })
      .sort({ createdAt: -1 })
      .limit(4)
      .lean(),
    Booking.aggregate([
      {
        $match: {
          deletedAt: null,
          status: "confirmed",
          $or: [
            { endDate: { $gte: today } },
            { endDate: { $exists: false } },
            { endDate: "" },
          ],
        },
      },
      { $group: { _id: "$shift", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Payment.aggregate([
      { $match: { deletedAt: null, status: { $ne: "refunded" } } },
      {
        $group: {
          _id: { $substrCP: [{ $ifNull: ["$paidAt", ""] }, 0, 7] },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Expense.aggregate([
      { $match: { deletedAt: null } },
      {
        $group: {
          _id: { $substrCP: [{ $ifNull: ["$date", ""] }, 0, 7] },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const monthSet = new Set<string>();
  const revByMonth = new Map<string, number>();
  const expByMonth = new Map<string, number>();
  for (const r of monthlyPaymentsAgg as { _id: string; total: number }[]) {
    if (r._id && r._id.length === 7) {
      monthSet.add(r._id);
      revByMonth.set(r._id, r.total);
    }
  }
  for (const e of monthlyExpensesAgg as { _id: string; total: number }[]) {
    if (e._id && e._id.length === 7) {
      monthSet.add(e._id);
      expByMonth.set(e._id, e.total);
    }
  }
  const chartMonths = Array.from(monthSet).sort().slice(-6);
  const rawMax = Math.max(
    1,
    ...chartMonths.map((m) => Math.max(revByMonth.get(m) || 0, expByMonth.get(m) || 0))
  );
  // Nice rounded Y-axis ceiling
  const stepUnit = rawMax <= 1000 ? 250 : rawMax <= 5000 ? 1000 : rawMax <= 25000 ? 5000 : rawMax <= 100000 ? 25000 : 50000;
  const chartMax = Math.ceil(rawMax / stepUnit) * stepUnit;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(chartMax * f));

  const shiftRows = shiftAgg as { _id: string; count: number }[];
  const totalShiftBookings = shiftRows.reduce((s, x) => s + x.count, 0);

  const occupiedSeats = activeSeatBookings.length;
  const availableSeats = Math.max(0, totalSeats - occupiedSeats);
  const occupancyPct =
    totalSeats > 0
      ? Math.min(100, Math.round((occupiedSeats / totalSeats) * 100))
      : 0;

  const totalCollected = Number(paymentsAgg[0]?.total || 0);
  const totalExpenses = Number(expensesAgg[0]?.total || 0);
  const netProfit = totalCollected - totalExpenses;
  const pendingDues = dueBookings.reduce((sum, b) => {
    const payable = Math.max(0, (b.planPrice || 0) - (b.discount || 0));
    const due = Math.max(0, payable - (b.amountPaid || 0));
    return sum + due;
  }, 0);

  // SVG Donut math
  const donutR = 38;
  const donutC = 2 * Math.PI * donutR;
  const donutOffset = donutC - (occupancyPct / 100) * donutC;

  // SVG Grouped Bar Chart layout
  const svgW = 540;
  const svgH = 220;
  const padL = 50;
  const padR = 12;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const slotW = chartMonths.length > 0 ? plotW / chartMonths.length : plotW;
  const barW = Math.min(22, Math.max(10, slotW * 0.24));
  const barGap = 5;

  const quickStats = [
    { label: "Expiring (3d)", value: expiringSoonCount, href: "/admin/bookings", color: expiringSoonCount > 0 ? "#b45309" : "#2b1d16" },
    { label: "Expired", value: expiredCount, href: "/admin/bookings", color: expiredCount > 0 ? "#b91c1c" : "#2b1d16" },
    { label: "New Bookings", value: newBook, href: "/admin/bookings", color: "#5a0b0d" },
    { label: "Enquiries", value: newEnq, href: "/admin/enquiries", color: "#5a0b0d" },
    { label: "Members", value: customers, href: "/admin/customers", color: "#2b1d16" },
    { label: "Pending Reviews", value: pending, href: "/admin/reviews", color: pending > 0 ? "#b45309" : "#2b1d16" },
  ];

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* Action Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          padding: "10px 12px",
          background: "#ffffff",
          border: "1px solid #eadfcd",
          borderRadius: 12,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <Link
            href="/admin/bookings"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "8px 14px",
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
            <FaCalendarPlus size={12} />
            Walk-in Booking
          </Link>

          <RemindersButton label="Send Reminders" />

          <Link
            href="/admin/seats"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "8px 13px",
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
            <FaChair size={12} color="#5a0b0d" />
            Seats
          </Link>

          <Link
            href="/admin/payments"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "8px 13px",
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
            <FaMoneyBillWave size={12} color="#15803d" />
            Payments
          </Link>

          {!isStaff && (
            <Link
              href="/admin/expenses"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "8px 13px",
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
              <FaReceipt size={12} color="#b91c1c" />
              Expenses
            </Link>
          )}
        </div>

        <Link
          href="/"
          target="_blank"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 13px",
            borderRadius: 8,
            background: "#f5ebd9",
            border: "1px solid #dfc594",
            color: "#5a0b0d",
            fontSize: "0.82rem",
            fontWeight: 600,
            textDecoration: "none",
            whiteSpace: "nowrap",
          }}
        >
          <FaExternalLinkAlt size={11} />
          Website
        </Link>
      </div>

      {/* Primary KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        <Link href="/admin/seats" className="sr-kpi sr-kpi--available" style={{ textDecoration: "none", padding: "16px 18px" }}>
          <div className="sr-kpi-top">
            <span className="sr-kpi-label">Available Seats</span>
            <span className="sr-kpi-icon"><FaChair size={14} /></span>
          </div>
          <div className="sr-kpi-value" style={{ fontSize: "1.65rem" }}>
            {availableSeats}
            <span style={{ fontSize: "0.95rem", color: "#8c7a6b", fontWeight: 500 }}> / {totalSeats}</span>
          </div>
        </Link>

        {!isStaff && (
          <Link href="/admin/payments" className="sr-kpi sr-kpi--available" style={{ textDecoration: "none", padding: "16px 18px" }}>
            <div className="sr-kpi-top">
              <span className="sr-kpi-label">Revenue</span>
              <span className="sr-kpi-icon"><FaMoneyBillWave size={14} /></span>
            </div>
            <div className="sr-kpi-value" style={{ fontSize: "1.65rem" }}>
              ₹{totalCollected.toLocaleString("en-IN")}
            </div>
          </Link>
        )}

        <Link href="/admin/bookings" className="sr-kpi sr-kpi--maint" style={{ textDecoration: "none", padding: "16px 18px" }}>
          <div className="sr-kpi-top">
            <span className="sr-kpi-label">Pending Dues</span>
            <span className="sr-kpi-icon"><FaReceipt size={13} /></span>
          </div>
          <div className="sr-kpi-value" style={{ fontSize: "1.65rem", color: pendingDues > 0 ? "#b45309" : undefined }}>
            ₹{pendingDues.toLocaleString("en-IN")}
          </div>
        </Link>

        {!isStaff && (
          <Link href="/admin/expenses" className="sr-kpi" style={{ textDecoration: "none", padding: "16px 18px" }}>
            <div className="sr-kpi-top">
              <span className="sr-kpi-label">Net Profit</span>
              <span className="sr-kpi-icon"><FaWallet size={13} /></span>
            </div>
            <div
              className="sr-kpi-value"
              style={{ fontSize: "1.65rem", color: netProfit >= 0 ? "#166534" : "#b91c1c" }}
            >
              ₹{netProfit.toLocaleString("en-IN")}
            </div>
          </Link>
        )}
      </div>

      {/* Compact Counters Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
          background: "#ffffff",
          border: "1px solid #eadfcd",
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        {quickStats.map((s, idx) => (
          <Link
            key={s.label}
            href={s.href}
            style={{
              padding: "11px 14px",
              textDecoration: "none",
              borderRight: idx < quickStats.length - 1 ? "1px solid #f2e8da" : "none",
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#8c7a6b" }}>
              {s.label}
            </span>
            <strong style={{ fontSize: "1.18rem", color: s.color }}>{s.value}</strong>
          </Link>
        ))}
      </div>

      {/* Charts Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isStaff ? "1fr" : "minmax(0, 1.55fr) minmax(0, 1fr)",
          gap: 16,
          alignItems: "stretch",
        }}
      >
        {!isStaff && (
          <section className="d-card" style={{ margin: 0, display: "flex", flexDirection: "column" }}>
            <div className="adm-card-head" style={{ marginBottom: 10 }}>
              <h2 style={{ fontSize: "0.98rem" }}>Revenue vs Expenses</h2>
              <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: "0.76rem", fontWeight: 600, color: "#6b5344" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: "#5a0b0d", display: "inline-block" }} />
                  Revenue
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: "#c89b3c", display: "inline-block" }} />
                  Expense
                </span>
              </div>
            </div>

            {chartMonths.length === 0 ? (
              <p className="d-empty">No data yet.</p>
            ) : (
              <div style={{ width: "100%", overflowX: "auto" }}>
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  style={{ width: "100%", height: "auto", display: "block" }}
                  role="img"
                  aria-label="Monthly Revenue vs Expenses Chart"
                >
                  {/* Horizontal Grid Lines + Y-Axis */}
                  {yTicks.map((t) => {
                    const y = padT + plotH - (t / chartMax) * plotH;
                    return (
                      <g key={t}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={svgW - padR}
                          y2={y}
                          stroke={t === 0 ? "#d6c6b0" : "#efe6d8"}
                          strokeDasharray={t === 0 ? undefined : "3 3"}
                          strokeWidth={1}
                        />
                        <text
                          x={padL - 8}
                          y={y + 3.5}
                          textAnchor="end"
                          fill="#8c7a6b"
                          fontSize="10"
                          fontWeight="600"
                        >
                          {formatCompactMoney(t)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars */}
                  {chartMonths.map((m, idx) => {
                    const rev = revByMonth.get(m) || 0;
                    const exp = expByMonth.get(m) || 0;
                    const cx = padL + slotW * idx + slotW / 2;
                    const revH = rev > 0 ? Math.max(4, (rev / chartMax) * plotH) : 0;
                    const expH = exp > 0 ? Math.max(4, (exp / chartMax) * plotH) : 0;
                    const revX = cx - barW - barGap / 2;
                    const expX = cx + barGap / 2;
                    const revY = padT + plotH - revH;
                    const expY = padT + plotH - expH;

                    return (
                      <g key={m}>
                        <rect
                          x={revX}
                          y={revY}
                          width={barW}
                          height={revH}
                          rx={4}
                          fill="#5a0b0d"
                        >
                          <title>{`Revenue (${formatShortMonth(m)}): ₹${rev.toLocaleString("en-IN")}`}</title>
                        </rect>
                        {rev > 0 && (
                          <text
                            x={revX + barW / 2}
                            y={revY - 4}
                            textAnchor="middle"
                            fill="#5a0b0d"
                            fontSize="9"
                            fontWeight="700"
                          >
                            {formatCompactMoney(rev)}
                          </text>
                        )}

                        <rect
                          x={expX}
                          y={expY}
                          width={barW}
                          height={expH}
                          rx={4}
                          fill="#c89b3c"
                        >
                          <title>{`Expense (${formatShortMonth(m)}): ₹${exp.toLocaleString("en-IN")}`}</title>
                        </rect>
                        {exp > 0 && (
                          <text
                            x={expX + barW / 2}
                            y={expY - 4}
                            textAnchor="middle"
                            fill="#8a6518"
                            fontSize="9"
                            fontWeight="700"
                          >
                            {formatCompactMoney(exp)}
                          </text>
                        )}

                        <text
                          x={cx}
                          y={svgH - 10}
                          textAnchor="middle"
                          fill="#6b5344"
                          fontSize="10.5"
                          fontWeight="600"
                        >
                          {formatShortMonth(m)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </section>
        )}

        <section className="d-card" style={{ margin: 0, display: "flex", flexDirection: "column" }}>
          <div className="adm-card-head" style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: "0.98rem" }}>Occupancy &amp; Shifts</h2>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 16 }}>
            <svg width="96" height="96" viewBox="0 0 96 96" style={{ flexShrink: 0 }}>
              <circle cx="48" cy="48" r={donutR} fill="none" stroke="#f0e6d8" strokeWidth="10" />
              <circle
                cx="48"
                cy="48"
                r={donutR}
                fill="none"
                stroke="#5a0b0d"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={donutC}
                strokeDashoffset={donutOffset}
                transform="rotate(-90 48 48)"
              />
              <text x="48" y="47" textAnchor="middle" fill="#5a0b0d" fontSize="18" fontWeight="800">
                {occupancyPct}%
              </text>
              <text x="48" y="61" textAnchor="middle" fill="#8c7a6b" fontSize="9.5" fontWeight="600">
                Occupied
              </text>
            </svg>
            <div style={{ display: "grid", gap: 6, fontSize: "0.84rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#5a0b0d" }} />
                <span style={{ color: "#6b5344" }}>Occupied:</span>
                <strong>{occupiedSeats}</strong>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#e5d7c3" }} />
                <span style={{ color: "#6b5344" }}>Available:</span>
                <strong>{availableSeats}</strong>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#c89b3c" }} />
                <span style={{ color: "#6b5344" }}>Active:</span>
                <strong>{totalShiftBookings}</strong>
              </div>
            </div>
          </div>

          {shiftRows.length === 0 ? (
            <p className="d-empty" style={{ marginTop: 4 }}>No active shifts.</p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {shiftRows.map((s) => {
                const pct = totalShiftBookings > 0 ? Math.round((s.count / totalShiftBookings) * 100) : 0;
                return (
                  <div key={s._id || "Unassigned"}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: 4 }}>
                      <span style={{ color: "#2b1d16", fontWeight: 600 }}>{s._id || "Unassigned"}</span>
                      <span style={{ color: "#6b5344", whiteSpace: "nowrap" }}>
                        <strong>{s.count}</strong> · {pct}%
                      </span>
                    </div>
                    <div style={{ height: 6, background: "#f2e8da", borderRadius: 99, overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${pct}%`,
                          background: "#5a0b0d",
                          borderRadius: 99,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.55fr) minmax(0, 1fr)",
          gap: 16,
          alignItems: "start",
        }}
      >
        <section className="d-card" style={{ margin: 0 }}>
          <div className="adm-card-head">
            <h2 style={{ fontSize: "0.98rem" }}>Recent Bookings</h2>
            <Link className="adm-card-link" href="/admin/bookings" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              All <FaArrowRight size={10} />
            </Link>
          </div>
          <Table
            rows={recentBookings.map((b) => ({
              id: String(b._id),
              customerName: b.customerName,
              planName: b.planName,
              seatNumber: b.seatNumber || "Auto",
              endDate: b.endDate || "—",
              status: b.status,
            }))}
            empty="No bookings yet."
            cols={[
              { h: "Member", r: (x) => <strong>{x.customerName}</strong> },
              { h: "Plan", r: (x) => <span style={{ whiteSpace: "nowrap" }}>{x.planName}</span> },
              {
                h: "Seat",
                r: (x) => (
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 7px",
                      borderRadius: 5,
                      background: "#f5ebd9",
                      color: "#5a0b0d",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                    }}
                  >
                    {x.seatNumber}
                  </span>
                ),
              },
              { h: "Valid Till", r: (x) => <span style={{ fontSize: "0.82rem", color: "#6b5344", whiteSpace: "nowrap" }}>{x.endDate}</span> },
              { h: "Status", r: (x) => <Badge text={x.status} /> },
            ]}
          />
        </section>

        <section className="d-card" style={{ margin: 0 }}>
          <div className="adm-card-head">
            <h2 style={{ fontSize: "0.98rem" }}>Recent Enquiries</h2>
            <Link className="adm-card-link" href="/admin/enquiries" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              All <FaArrowRight size={10} />
            </Link>
          </div>

          {recentEnquiries.length === 0 ? (
            <p className="d-empty">No enquiries yet.</p>
          ) : (
            <div className="adm-enq-list" style={{ gap: 8 }}>
              {recentEnquiries.map((item) => (
                <div
                  key={String(item._id)}
                  className="adm-enq-item"
                  style={{
                    padding: "9px 12px",
                    borderRadius: 8,
                    background: "#faf7f2",
                    border: "1px solid #eadfcd",
                  }}
                >
                  <div className="adm-enq-top">
                    <strong style={{ color: "#2b1d16" }}>{item.name}</strong>
                    <Badge text={item.status} />
                  </div>
                  <p style={{ margin: "3px 0 0", fontSize: "0.8rem", color: "#6b5344" }}>
                    {item.subject || item.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
