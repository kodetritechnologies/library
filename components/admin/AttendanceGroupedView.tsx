"use client";

import { useCallback, useEffect, useState } from "react";
import { FaCalendarDay, FaEye, FaPlus } from "react-icons/fa";
import { Badge, Card, Table } from "@/components/ui";
import AdminModal from "./AdminModal";
import LibraryDeskQrCard from "./LibraryDeskQrCard";
import CustomerEmailSelect from "./CustomerEmailSelect";
import SeatAsyncSelect from "./SeatAsyncSelect";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

interface StudentSummaryRow {
  _id: string;
  customerEmail: string;
  customerName: string;
  seatNumber: string;
  lastDate: string;
  lastCheckIn: string;
  lastCheckOut: string;
  lastStatus: string;
  totalEntries: number;
  totalDays: number;
  todayEntries: number;
  openToday: boolean;
  alertToday: boolean;
}

interface AttendanceRecord {
  _id: string;
  customerName: string;
  customerEmail: string;
  seatNumber?: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  status: "present" | "expired_alert";
  note?: string;
}

function formatReadableDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AttendanceGroupedView() {
  const [rows, setRows] = useState<StudentSummaryRow[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Day-wise attendance modal state
  const [selectedStudent, setSelectedStudent] = useState<StudentSummaryRow | null>(null);
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Manual entry modal state
  const [showAdd, setShowAdd] = useState(false);
  const [formEmail, setFormEmail] = useState("");
  const [formName, setFormName] = useState("");
  const [formSeat, setFormSeat] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadList = useCallback(
    async (p = page, q = search) => {
      try {
        const params = new URLSearchParams({
          grouped: "true",
          page: String(p),
          count: "10",
          search: q,
        });
        const res = await fetch(`/api/attendance?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        setRows(json?.data?.data || []);
        setTotalPages(Number(json?.data?.totalPages || 1));
        setTotalData(Number(json?.data?.totalData || 0));
      } finally {
        setLoading(false);
      }
    },
    [page, search]
  );

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      grouped: "true",
      page: String(page),
      count: "10",
      search,
    });
    fetch(`/api/attendance?${params.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        setRows(json?.data?.data || []);
        setTotalPages(Number(json?.data?.totalPages || 1));
        setTotalData(Number(json?.data?.totalData || 0));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search]);

  const loadStudentHistory = async (student: StudentSummaryRow) => {
    setSelectedStudent(student);
    setHistoryLoading(true);
    try {
      const params = new URLSearchParams({
        customerEmail: student.customerEmail,
        count: "100",
        page: "1",
      });
      const res = await fetch(`/api/attendance?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      setHistory(json?.data?.data || []);
    } catch {
      notifyError("Failed to load attendance history.");
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleCheckOut = async (record: AttendanceRecord) => {
    try {
      const res = await fetch("/api/attendance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: record._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notifySuccess(data.message || "Checked out!");
        if (selectedStudent) loadStudentHistory(selectedStudent);
        loadList(page, search);
      } else {
        notifyError(data.message || "Check-out failed.");
      }
    } catch {
      notifyError("Network error.");
    }
  };

  const handleManualCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmail.trim()) {
      notifyError("Student email is required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerEmail: formEmail.trim(),
          customerName: formName.trim(),
          seatNumber: formSeat.trim(),
          note: "Manual Check-In",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data?.data?.status === "expired_alert") {
          notifyError(data.message || "Membership expired alert!");
        } else {
          notifySuccess(data.message || "Checked in!");
        }
        setShowAdd(false);
        setFormEmail("");
        setFormName("");
        setFormSeat("");
        loadList(1, search);
        setPage(1);
      } else {
        notifyError(data.message || "Check-in failed.");
      }
    } catch {
      notifyError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  // Group modal records by date (YYYY-MM-DD, newest date first)
  const dayGroups = Array.from(
    history
      .reduce<Map<string, AttendanceRecord[]>>((acc, rec) => {
        const key = rec.date || "Unknown";
        const list = acc.get(key) || [];
        list.push(rec);
        acc.set(key, list);
        return acc;
      }, new Map())
      .entries()
  ).sort(([a], [b]) => b.localeCompare(a));

  return (
    <Card title="Attendance">
      <div style={{ marginBottom: 14 }}>
        <LibraryDeskQrCard />
      </div>

      <div className="d-toolbar">
        <input
          type="search"
          className="d-input"
          style={{ maxWidth: 320 }}
          placeholder="Search student, email or seat..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <div className="d-actions">
          <span style={{ fontSize: "0.85rem", color: "#6b5344" }}>
            Students: {totalData}
          </span>
          <button
            type="button"
            className="btn sm"
            onClick={() => setShowAdd(true)}
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <FaPlus size={11} /> Add Entry
          </button>
        </div>
      </div>

      {loading ? (
        <p className="d-empty">Loading...</p>
      ) : (
        <Table
          rows={rows}
          empty="No attendance records yet."
          cols={[
            {
              h: "Student",
              r: (x) => {
                const initials = String(x.customerName || "S")
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || "")
                  .join("");
                return (
                  <div className="cust-member">
                    <span className="cust-avatar">{initials || "S"}</span>
                    <div className="cust-member-meta">
                      <span className="cust-member-name">{x.customerName}</span>
                      <span className="gal-path">{x.customerEmail}</span>
                    </div>
                  </div>
                );
              },
            },
            {
              h: "Seat",
              r: (x) => (
                <span className="cust-exam-tag">{x.seatNumber || "—"}</span>
              ),
            },
            {
              h: "Days",
              r: (x) => (
                <span style={{ fontWeight: 600, color: "#3d2c22", whiteSpace: "nowrap" }}>
                  {x.totalDays} {x.totalDays === 1 ? "day" : "days"}{" "}
                  <span style={{ color: "#8c7a6b", fontWeight: 500, fontSize: "0.78rem" }}>
                    ({x.totalEntries})
                  </span>
                </span>
              ),
            },
            {
              h: "Last Visit",
              r: (x) => (
                <span style={{ whiteSpace: "nowrap", fontSize: "0.84rem", color: "#5a4436" }}>
                  {formatReadableDate(x.lastDate)}
                </span>
              ),
            },
            {
              h: "Today",
              r: (x) => (
                <Badge
                  text={
                    x.alertToday
                      ? "Alert"
                      : x.openToday
                        ? "Checked In"
                        : x.todayEntries > 0
                          ? "Checked Out"
                          : "Absent"
                  }
                />
              ),
            },
            {
              h: "Action",
              r: (x) => (
                <button
                  type="button"
                  className="btn sm ghost"
                  onClick={() => loadStudentHistory(x)}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}
                >
                  <FaEye size={12} /> View Attendance
                </button>
              ),
            },
          ]}
        />
      )}

      {totalPages > 1 && (
        <div className="d-pagination">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="d-actions">
            <button
              type="button"
              className="btn sm ghost"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn sm ghost"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Day-wise Attendance Modal */}
      <AdminModal
        open={Boolean(selectedStudent)}
        onClose={() => {
          setSelectedStudent(null);
          setHistory([]);
        }}
        title={selectedStudent?.customerName || "Attendance"}
        subtitle={
          selectedStudent
            ? `${selectedStudent.customerEmail}${selectedStudent.seatNumber ? ` · Seat ${selectedStudent.seatNumber}` : ""}`
            : undefined
        }
        maxWidth={640}
      >
        {historyLoading ? (
          <p className="d-empty">Loading attendance...</p>
        ) : dayGroups.length === 0 ? (
          <p className="d-empty">No attendance records found.</p>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {dayGroups.map(([date, sessions]) => (
              <div
                key={date}
                style={{
                  border: "1px solid #e6d8c3",
                  borderRadius: 10,
                  overflow: "hidden",
                  background: "#ffffff",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 12px",
                    background: "#faf4ea",
                    borderBottom: "1px solid #eadfcd",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    color: "#5a0b0d",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <FaCalendarDay size={12} />
                    {formatReadableDate(date)}
                  </span>
                  <span style={{ fontSize: "0.75rem", color: "#6b5344" }}>
                    {sessions.length} {sessions.length === 1 ? "session" : "sessions"}
                  </span>
                </div>

                <div style={{ display: "grid" }}>
                  {sessions.map((rec, idx) => (
                    <div
                      key={rec._id}
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        padding: "9px 12px",
                        borderTop: idx > 0 ? "1px solid #f2ebe0" : "none",
                        fontSize: "0.84rem",
                      }}
                    >
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", alignItems: "center" }}>
                        <span>
                          <strong>In:</strong> {rec.checkInTime}
                        </span>
                        <span>
                          <strong>Out:</strong> {rec.checkOutTime || "—"}
                        </span>
                        {rec.seatNumber && (
                          <span style={{ color: "#7c6252", fontSize: "0.78rem" }}>
                            ({rec.seatNumber})
                          </span>
                        )}
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Badge
                          text={
                            rec.status === "expired_alert"
                              ? "Alert"
                              : rec.checkOutTime
                                ? "Checked Out"
                                : "Checked In"
                          }
                        />
                        {!rec.checkOutTime && (
                          <button
                            type="button"
                            className="btn sm ghost"
                            style={{ padding: "4px 10px", fontSize: "0.75rem" }}
                            onClick={() => handleCheckOut(rec)}
                          >
                            Check Out
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminModal>

      {/* Manual Entry Modal */}
      <AdminModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add Attendance Entry"
        maxWidth={500}
      >
        <form onSubmit={handleManualCheckIn} style={{ display: "grid", gap: 14 }}>
          <div className="stg-field">
            <label className="stg-label">Student Email *</label>
            <CustomerEmailSelect
              value={formEmail}
              onChange={setFormEmail}
              onSelectCustomer={(c) => {
                if (!c) return;
                setFormEmail(c.email);
                setFormName(c.name || "");
              }}
            />
          </div>
          <div className="stg-field">
            <label className="stg-label">Student Name</label>
            <input
              className="stg-input"
              placeholder="Optional"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
            />
          </div>
          <div className="stg-field">
            <label className="stg-label">Seat No.</label>
            <SeatAsyncSelect
              value={formSeat}
              onChange={setFormSeat}
              placeholder="Auto from booking"
            />
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              paddingTop: 12,
              borderTop: "1px solid #efe4d7",
            }}
          >
            <button
              type="button"
              className="btn sm ghost"
              onClick={() => setShowAdd(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn sm" disabled={submitting}>
              {submitting ? "Saving..." : "Check In"}
            </button>
          </div>
        </form>
      </AdminModal>
    </Card>
  );
}
