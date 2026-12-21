"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  FaChevronDown,
  FaExclamationCircle,
  FaKey,
  FaPlus,
  FaSave,
  FaSearch,
  FaTimes,
  FaTrash,
  FaUndo,
  FaUserCheck,
} from "react-icons/fa";
import { Pagination } from "@/components/ui";
import { confirmDelete } from "@/lib/helpers/confirm";
import type { PaginationMeta } from "@/lib/helpers/paginate";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import { isValidEmail } from "@/lib/settings-validation";

interface LockerItem {
  _id: string;
  lockerNumber: string;
  assignedToName?: string;
  assignedToEmail?: string;
  depositAmount: number;
  depositStatus: "none" | "paid" | "refunded";
  status: "available" | "occupied" | "maintenance";
  notes?: string;
}

interface StudentOption {
  _id: string;
  name?: string;
  email: string;
  phone?: string;
}

const DEFAULT_PAGINATION: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 20,
  totalPages: 1,
  hasPrev: false,
  hasNext: false,
};

const STUDENT_PAGE_SIZE = 10;

export default function LockerRoomManager() {
  const [lockers, setLockers] = useState<LockerItem[]>([]);
  const [counts, setCounts] = useState({
    total: 0,
    available: 0,
    occupied: 0,
    maintenance: 0,
  });
  const [nextSuggestion, setNextSuggestion] = useState("L-51");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "available" | "occupied" | "maintenance">("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [addingBulk, setAddingBulk] = useState(false);

  // Selected locker modal
  const [selected, setSelected] = useState<LockerItem | null>(null);
  const [assignedToName, setAssignedToName] = useState("");
  const [assignedToEmail, setAssignedToEmail] = useState("");
  const [depositAmount, setDepositAmount] = useState("0");
  const [depositStatus, setDepositStatus] = useState<"none" | "paid" | "refunded">("none");
  const [status, setStatus] = useState<"available" | "occupied" | "maintenance">("available");
  const [notes, setNotes] = useState("");
  const [formErr, setFormErr] = useState<{
    name?: string;
    email?: string;
    deposit?: string;
  }>({});
  const [saving, setSaving] = useState(false);

  // Lazy-loading registered student email picker
  const [pickerOpen, setPickerOpen] = useState(false);
  const [studentQuery, setStudentQuery] = useState("");
  const [debouncedStudentQuery, setDebouncedStudentQuery] = useState("");
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [studentPage, setStudentPage] = useState(1);
  const [studentHasMore, setStudentHasMore] = useState(false);
  const [studentLoading, setStudentLoading] = useState(false);
  const [studentTotal, setStudentTotal] = useState(0);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  // Add single locker modal
  const [addOpen, setAddOpen] = useState(false);
  const [newNumber, setNewNumber] = useState("");
  const [newErr, setNewErr] = useState("");
  const [creatingOne, setCreatingOne] = useState(false);

  // Debounce locker search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  // Debounce student picker search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedStudentQuery(studentQuery.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [studentQuery]);

  // Close picker on outside click
  useEffect(() => {
    if (!pickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [pickerOpen]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        count: String(limit),
      });
      if (filter !== "all") qs.set("status", filter);
      if (debouncedSearch) qs.set("search", debouncedSearch);

      const res = await fetch(`/api/lockers?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      const pageData = json?.data;
      const list: LockerItem[] = pageData?.data || [];
      list.sort((a, b) =>
        a.lockerNumber.localeCompare(b.lockerNumber, undefined, { numeric: true })
      );
      setLockers(list);

      const total = Number(pageData?.totalCount ?? list.length);
      const totalPages = Math.max(1, Number(pageData?.totalPages ?? Math.ceil(total / limit)));
      setPagination({
        total,
        page: Number(pageData?.currentPage ?? page),
        limit,
        totalPages,
        hasPrev: page > 1,
        hasNext: page < totalPages,
      });

      if (json?.counts) {
        setCounts(json.counts);
      }
      if (json?.nextSuggestion) {
        setNextSuggestion(json.nextSuggestion);
      }
    } catch {
      notifyError("Failed to load lockers.");
    } finally {
      setLoading(false);
    }
  }, [page, limit, filter, debouncedSearch]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load().catch(() => {});
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const loadStudents = useCallback(
    async (targetPage: number, queryStr: string, append: boolean) => {
      setStudentLoading(true);
      try {
        const qs = new URLSearchParams({
          page: String(targetPage),
          count: String(STUDENT_PAGE_SIZE),
        });
        if (queryStr) qs.set("search", queryStr);

        const res = await fetch(`/api/customers?${qs.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        const pageData = json?.data;
        const rows: StudentOption[] = (pageData?.data || []).map(
          (c: { _id: string; name?: string; email?: string; phone?: string }) => ({
            _id: c._id,
            name: c.name || "",
            email: c.email || "",
            phone: c.phone || "",
          })
        );
        const total = Number(pageData?.totalCount ?? rows.length);
        const totalPages = Math.max(
          1,
          Number(pageData?.totalPages ?? Math.ceil(total / STUDENT_PAGE_SIZE))
        );
        setStudents((prev) => {
          if (!append) return rows;
          const seen = new Set(prev.map((x) => x._id));
          return [...prev, ...rows.filter((x) => !seen.has(x._id))];
        });
        setStudentPage(targetPage);
        setStudentTotal(total);
        setStudentHasMore(targetPage < totalPages);
      } catch {
        notifyError("Failed to load student accounts.");
      } finally {
        setStudentLoading(false);
      }
    },
    []
  );

  // Refetch page 1 when picker opens or debounced search changes
  useEffect(() => {
    if (!pickerOpen) return;
    const t = setTimeout(() => {
      void loadStudents(1, debouncedStudentQuery, false).catch(() => {});
    }, 0);
    return () => clearTimeout(t);
  }, [pickerOpen, debouncedStudentQuery, loadStudents]);

  const openLocker = (locker: LockerItem) => {
    setSelected(locker);
    setAssignedToName(locker.assignedToName || "");
    setAssignedToEmail(locker.assignedToEmail || "");
    setDepositAmount(String(locker.depositAmount ?? 0));
    setDepositStatus(locker.depositStatus || "none");
    setStatus(locker.status || "available");
    setNotes(locker.notes || "");
    setFormErr({});
    setPickerOpen(false);
    setStudentQuery("");
    setStudents([]);
    setStudentPage(1);
    setStudentHasMore(false);
  };

  const validateLockerNumber = (raw: string): string => {
    const val = raw.trim().toUpperCase();
    if (!val) return "Locker number is required (e.g. L-51).";
    if (!/^[A-Z0-9-]{1,15}$/.test(val)) {
      return "Use only letters, numbers, and hyphens (max 15 chars).";
    }
    if (lockers.some((l) => l.lockerNumber.trim().toUpperCase() === val)) {
      return `Locker ${val} already exists.`;
    }
    return "";
  };

  const handleSelectStudent = (student: StudentOption) => {
    setAssignedToEmail(student.email);
    setAssignedToName(student.name || assignedToName);
    if (status === "available") setStatus("occupied");
    setPickerOpen(false);
    setStudentQuery("");
    setFormErr((prev) => ({
      ...prev,
      email: undefined,
      name: (student.name || assignedToName).trim().length >= 2 ? undefined : prev.name,
    }));
  };

  const handleSaveSelected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;

    const errs: { name?: string; email?: string; deposit?: string } = {};
    const nameTrim = assignedToName.trim();
    const emailTrim = assignedToEmail.trim();
    const depNum = Number(depositAmount || 0);
    const finalStatus =
      status === "maintenance"
        ? "maintenance"
        : nameTrim || emailTrim
          ? "occupied"
          : status;

    if (finalStatus === "occupied" && !emailTrim) {
      errs.email = "Select a registered student account email.";
    } else if (emailTrim && !isValidEmail(emailTrim)) {
      errs.email = "Enter a valid registered student email.";
    }
    if (finalStatus === "occupied" && nameTrim.length < 2) {
      errs.name = "Student name is required (min 2 chars) for an occupied locker.";
    }
    if (Number.isNaN(depNum) || depNum < 0 || depNum > 50000) {
      errs.deposit = "Deposit must be between ₹0 and ₹50,000.";
    } else if (depositStatus === "paid" && depNum <= 0) {
      errs.deposit = "Enter deposit amount > ₹0 when status is Paid.";
    }
    setFormErr(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/lockers/${selected._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedToName: nameTrim,
          assignedToEmail: emailTrim.toLowerCase(),
          depositAmount: depNum,
          depositStatus:
            depNum === 0 ? "none" : depositStatus === "none" ? "paid" : depositStatus,
          status: finalStatus,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 400 || res.status === 409) {
          setFormErr((prev) => ({
            ...prev,
            email: data.message || "Invalid or duplicate student email.",
          }));
          return;
        }
        notifyError(data.message || "Update failed");
        return;
      }
      notifySuccess(`Locker ${selected.lockerNumber} updated!`);
      setSelected(null);
      load();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleRelease = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/lockers/${selected._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedToName: "",
          assignedToEmail: "",
          status: "available",
          depositStatus: selected.depositAmount > 0 ? "refunded" : "none",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.message || "Release failed");
        return;
      }
      notifySuccess(`Locker ${selected.lockerNumber} released & now available!`);
      setSelected(null);
      load();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSelected = async () => {
    if (!selected) return;
    const ok = await confirmDelete(`locker ${selected.lockerNumber}`);
    if (!ok) return;
    try {
      const res = await fetch(`/api/lockers/${selected._id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Delete failed");
        return;
      }
      notifySuccess(`Locker ${selected.lockerNumber} removed.`);
      setSelected(null);
      load();
    } catch {
      notifyError("Network error. Please try again.");
    }
  };

  const handleAddBulk = async (count: number) => {
    setAddingBulk(true);
    try {
      const res = await fetch("/api/lockers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bulkCount: count }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.message || "Failed to add lockers");
        return;
      }
      notifySuccess(data.message || `Added ${count} lockers!`);
      load();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setAddingBulk(false);
    }
  };

  const handleCreateSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = newNumber.trim().toUpperCase();
    const err = validateLockerNumber(num);
    if (err) {
      setNewErr(err);
      return;
    }
    setNewErr("");
    setCreatingOne(true);
    try {
      const res = await fetch("/api/lockers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lockerNumber: num }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 400 || res.status === 409) {
          setNewErr(data.message || "Could not add locker.");
          return;
        }
        notifyError(data.message || "Could not add locker");
        return;
      }
      notifySuccess(data.message || `Locker ${num} added!`);
      setNewNumber("");
      setAddOpen(false);
      load();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setCreatingOne(false);
    }
  };

  return (
    <div className="stg-page" style={{ maxWidth: 1200 }}>
      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            <FaKey />
          </div>
          <div>
            <h2 className="stg-hero-title">Locker Cabinet Manager</h2>
            <p className="stg-hero-sub">
              Click any locker door to assign a registered student, track deposit, release, or mark maintenance.
            </p>
          </div>
        </div>

        <div className="stg-btn-row">
          <button
            type="button"
            className="stg-btn-secondary"
            disabled={addingBulk}
            onClick={() => handleAddBulk(10)}
          >
            <FaPlus size={11} />
            {addingBulk ? "Adding..." : "Add +10 Lockers"}
          </button>
          <button
            type="button"
            className="stg-btn-primary"
            style={{
              background: "linear-gradient(135deg, #f4c978 0%, #d4a853 100%)",
              color: "#3d0608",
            }}
            onClick={() => {
              setNewNumber(nextSuggestion);
              setNewErr("");
              setAddOpen(true);
            }}
          >
            <FaPlus size={12} />
            Add Locker
          </button>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="gal-toolbar">
        <div className="sr-tabs" style={{ flexWrap: "wrap" }}>
          {[
            { key: "all", label: `All (${counts.total})` },
            { key: "available", label: `Available (${counts.available})` },
            { key: "occupied", label: `Occupied (${counts.occupied})` },
            { key: "maintenance", label: `Maintenance (${counts.maintenance})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`sr-tab ${filter === tab.key ? "active" : ""}`}
              onClick={() => {
                setFilter(tab.key as typeof filter);
                setPage(1);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="gal-search-wrap">
          <FaSearch size={12} className="gal-search-icon" />
          <input
            className="stg-input"
            style={{ padding: "8px 12px 8px 32px", fontSize: "0.85rem" }}
            placeholder="Search locker or student..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Pure Realistic Locker Cabinet Grid (Paginated, No Table) */}
      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaKey />
            Physical Locker Bank
            <span className="gal-cat-count">{pagination.total}</span>
          </h3>
          <div className="lk-legend">
            <span className="lk-legend-item">
              <span className="lk-swatch avail" /> Available
            </span>
            <span className="lk-legend-item">
              <span className="lk-swatch occ" /> Occupied
            </span>
            <span className="lk-legend-item">
              <span className="lk-swatch maint" /> Maintenance
            </span>
          </div>
        </div>

        <div className="stg-card-body">
          {loading ? (
            <p className="d-empty">Loading locker cabinet...</p>
          ) : lockers.length === 0 ? (
            <p className="d-empty">No lockers match your filter.</p>
          ) : (
            <div className="lk-cabinet">
              {lockers.map((locker) => {
                const tone =
                  locker.status === "available"
                    ? "is-available"
                    : locker.status === "occupied"
                      ? "is-occupied"
                      : "is-maintenance";
                return (
                  <button
                    key={locker._id}
                    type="button"
                    className={`lk-door ${tone}`}
                    style={{ cursor: "pointer", fontFamily: "inherit", width: "100%" }}
                    onClick={() => openLocker(locker)}
                    title={
                      locker.assignedToName
                        ? `${locker.lockerNumber} — ${locker.assignedToName}`
                        : `${locker.lockerNumber} — ${locker.status}`
                    }
                  >
                    <div className="lk-vents" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </div>

                    <span className="lk-plate">{locker.lockerNumber}</span>

                    <div className="lk-latch" aria-hidden="true">
                      <span className="lk-handle" />
                      <span className="lk-keyhole" />
                    </div>

                    <div className="lk-foot">
                      <span>
                        {locker.status === "available"
                          ? "Open"
                          : locker.status === "occupied"
                            ? "In Use"
                            : "Repair"}
                      </span>
                      {locker.assignedToName && (
                        <span className="lk-sub">{locker.assignedToName}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div style={{ marginTop: 18 }}>
            <Pagination
              pagination={pagination}
              loading={loading}
              pageSizes={[10, 20, 30, 50]}
              onPageChange={(nextPage) => setPage(nextPage)}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </div>
        </div>
      </div>

      {/* Assign / Manage Locker Modal */}
      {selected && (
        <div
          className="rev-modal-overlay"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Manage Locker ${selected.lockerNumber}`}
        >
          <form
            className="rev-modal"
            style={{ maxWidth: 520, overflow: "visible" }}
            onSubmit={handleSaveSelected}
            noValidate
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rev-modal-head">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="fac-icon-badge">
                  <FaKey size={14} />
                </span>
                <div>
                  <strong style={{ color: "#3d2219", fontSize: "1.05rem" }}>
                    Locker {selected.lockerNumber}
                  </strong>
                  <div style={{ fontSize: "0.75rem", color: "#8b7263" }}>
                    Assign a registered student account, update deposit, or release key
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="cust-btn cust-btn--delete cust-icon-btn"
                aria-label="Close modal"
                onClick={() => setSelected(null)}
              >
                <FaTimes size={13} />
              </button>
            </div>

            <div style={{ padding: "18px 22px", display: "grid", gap: 14 }}>
              <div className="stg-grid">
                {/* Searchable Registered Student Email Picker (Lazy Loading) */}
                <div className="stg-field stg-span-2" ref={pickerRef} style={{ position: "relative" }}>
                  <label className="stg-label">
                    Student Email (Registered Accounts Only)
                  </label>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <button
                      type="button"
                      className={`stg-input ${formErr.email ? "is-error" : ""}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        textAlign: "left",
                        cursor: "pointer",
                        background: "#fff",
                        color: assignedToEmail ? "#3d2219" : "#8b7263",
                      }}
                      onClick={() => setPickerOpen((v) => !v)}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <FaUserCheck
                          size={13}
                          style={{ color: assignedToEmail ? "#5c0b0e" : "#b8a393", flexShrink: 0 }}
                        />
                        {assignedToEmail || "Click to search & select student email..."}
                      </span>
                      <FaChevronDown size={11} style={{ flexShrink: 0, opacity: 0.7 }} />
                    </button>

                    {assignedToEmail && (
                      <button
                        type="button"
                        className="cust-btn cust-btn--delete cust-icon-btn"
                        title="Clear student"
                        aria-label="Clear student"
                        onClick={() => {
                          setAssignedToEmail("");
                          setAssignedToName("");
                          setFormErr((prev) => ({ ...prev, email: undefined, name: undefined }));
                        }}
                      >
                        <FaTimes size={12} />
                      </button>
                    )}
                  </div>

                  {pickerOpen && (
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: "calc(100% + 6px)",
                        zIndex: 60,
                        background: "#fffdf8",
                        border: "1px solid #e2cfa8",
                        borderRadius: 12,
                        boxShadow: "0 16px 36px rgba(61, 6, 8, 0.18)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          padding: 10,
                          borderBottom: "1px solid #efe4ce",
                          position: "relative",
                        }}
                      >
                        <FaSearch
                          size={12}
                          style={{
                            position: "absolute",
                            left: 20,
                            top: "50%",
                            transform: "translateY(-50%)",
                            color: "#a08978",
                          }}
                        />
                        <input
                          className="stg-input"
                          autoFocus
                          style={{ padding: "8px 12px 8px 32px", fontSize: "0.84rem" }}
                          placeholder="Search by email, name or phone..."
                          value={studentQuery}
                          onChange={(e) => setStudentQuery(e.target.value)}
                        />
                      </div>

                      <div
                        style={{ maxHeight: 220, overflowY: "auto" }}
                        onScroll={(e) => {
                          const el = e.currentTarget;
                          if (
                            studentHasMore &&
                            !studentLoading &&
                            el.scrollTop + el.clientHeight >= el.scrollHeight - 24
                          ) {
                            loadStudents(studentPage + 1, debouncedStudentQuery, true).catch(
                              () => {}
                            );
                          }
                        }}
                      >
                        {students.length === 0 && studentLoading ? (
                          <div style={{ padding: 14, fontSize: "0.82rem", color: "#8b7263", textAlign: "center" }}>
                            Loading student accounts...
                          </div>
                        ) : students.length === 0 ? (
                          <div style={{ padding: 14, fontSize: "0.82rem", color: "#8b7263", textAlign: "center" }}>
                            No registered student account found.
                          </div>
                        ) : (
                          students.map((st) => {
                            const active =
                              assignedToEmail.toLowerCase() === st.email.toLowerCase();
                            return (
                              <button
                                key={st._id}
                                type="button"
                                onClick={() => handleSelectStudent(st)}
                                style={{
                                  width: "100%",
                                  padding: "9px 14px",
                                  textAlign: "left",
                                  border: "none",
                                  borderBottom: "1px solid #f4ebda",
                                  background: active ? "#f9efe0" : "transparent",
                                  cursor: "pointer",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: 2,
                                }}
                              >
                                <span
                                  style={{
                                    fontSize: "0.85rem",
                                    fontWeight: 600,
                                    color: "#3d2219",
                                  }}
                                >
                                  {st.email}
                                </span>
                                <span style={{ fontSize: "0.74rem", color: "#8b7263" }}>
                                  {st.name || "Unnamed Student"}
                                  {st.phone ? ` · ${st.phone}` : ""}
                                </span>
                              </button>
                            );
                          })
                        )}

                        {studentHasMore && (
                          <button
                            type="button"
                            disabled={studentLoading}
                            onClick={() =>
                              loadStudents(studentPage + 1, debouncedStudentQuery, true)
                            }
                            style={{
                              width: "100%",
                              padding: "9px 12px",
                              border: "none",
                              background: "#f8f0df",
                              color: "#5c0b0e",
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            {studentLoading
                              ? "Loading more..."
                              : `Load more (${students.length} of ${studentTotal})`}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {formErr.email && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {formErr.email}
                    </p>
                  )}
                </div>

                <div className="stg-field stg-span-2">
                  <label className="stg-label">Student Name</label>
                  <input
                    className={`stg-input ${formErr.name ? "is-error" : ""}`}
                    placeholder="Auto-filled from selected account"
                    value={assignedToName}
                    onChange={(e) => {
                      const v = e.target.value;
                      setAssignedToName(v);
                      setFormErr((prev) => ({
                        ...prev,
                        name:
                          status === "occupied" && v.trim().length < 2
                            ? "Student name is required (min 2 chars)."
                            : undefined,
                      }));
                    }}
                  />
                  {formErr.name && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {formErr.name}
                    </p>
                  )}
                </div>

                <div className="stg-field">
                  <label className="stg-label">Deposit (₹)</label>
                  <input
                    type="number"
                    min={0}
                    max={50000}
                    className={`stg-input ${formErr.deposit ? "is-error" : ""}`}
                    value={depositAmount}
                    onChange={(e) => {
                      const v = e.target.value;
                      setDepositAmount(v);
                      const n = Number(v || 0);
                      setFormErr((prev) => ({
                        ...prev,
                        deposit:
                          Number.isNaN(n) || n < 0 || n > 50000
                            ? "Deposit must be between ₹0 and ₹50,000."
                            : depositStatus === "paid" && n <= 0
                              ? "Enter deposit amount > ₹0 when status is Paid."
                              : undefined,
                      }));
                    }}
                  />
                  {formErr.deposit && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {formErr.deposit}
                    </p>
                  )}
                </div>

                <div className="stg-field">
                  <label className="stg-label">Deposit Status</label>
                  <select
                    className="stg-select"
                    value={depositStatus}
                    onChange={(e) => {
                      const next = e.target.value as "none" | "paid" | "refunded";
                      setDepositStatus(next);
                      const n = Number(depositAmount || 0);
                      setFormErr((prev) => ({
                        ...prev,
                        deposit:
                          next === "paid" && n <= 0
                            ? "Enter deposit amount > ₹0 when status is Paid."
                            : undefined,
                      }));
                    }}
                  >
                    <option value="none">None</option>
                    <option value="paid">Paid / Held</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>

                <div className="stg-field stg-span-2">
                  <label className="stg-label">Locker Status</label>
                  <select
                    className="stg-select"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as "available" | "occupied" | "maintenance")
                    }
                  >
                    <option value="available">Available (Open)</option>
                    <option value="occupied">Occupied (In Use)</option>
                    <option value="maintenance">Maintenance (Repair)</option>
                  </select>
                </div>

                <div className="stg-field stg-span-2">
                  <label className="stg-label">Notes (Optional)</label>
                  <input
                    className="stg-input"
                    placeholder="Key number or remark"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="rev-modal-foot" style={{ justifyContent: "space-between" }}>
              <div className="cust-actions">
                {selected.status === "occupied" && (
                  <button
                    type="button"
                    className="cust-btn cust-btn--activate"
                    disabled={saving}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                    onClick={handleRelease}
                  >
                    <FaUndo size={11} /> Release
                  </button>
                )}
                <button
                  type="button"
                  className="cust-btn cust-btn--delete cust-icon-btn"
                  title="Delete locker"
                  aria-label="Delete locker"
                  onClick={handleDeleteSelected}
                >
                  <FaTrash size={12} />
                </button>
              </div>

              <div className="stg-btn-row">
                <button
                  type="button"
                  className="stg-btn-secondary"
                  style={{ padding: "8px 14px", fontSize: "0.84rem" }}
                  onClick={() => setSelected(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="stg-btn-primary"
                  disabled={saving}
                  style={{ padding: "8px 18px", fontSize: "0.84rem" }}
                >
                  <FaSave size={12} />
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Add Single Locker Modal */}
      {addOpen && (
        <div
          className="rev-modal-overlay"
          onClick={() => setAddOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Add new locker"
        >
          <form
            className="rev-modal"
            style={{ maxWidth: 400 }}
            onSubmit={handleCreateSingle}
            noValidate
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rev-modal-head">
              <strong style={{ color: "#3d2219", fontSize: "1rem" }}>
                Add New Locker
              </strong>
              <button
                type="button"
                className="cust-btn cust-btn--delete cust-icon-btn"
                aria-label="Close modal"
                onClick={() => setAddOpen(false)}
              >
                <FaTimes size={13} />
              </button>
            </div>
            <div style={{ padding: "18px 22px" }}>
              <div className="stg-field">
                <label className="stg-label">Locker Number *</label>
                <input
                  className={`stg-input ${newErr ? "is-error" : ""}`}
                  placeholder="e.g. L-51"
                  value={newNumber}
                  autoFocus
                  onChange={(e) => {
                    const nextVal = e.target.value.toUpperCase();
                    setNewNumber(nextVal);
                    setNewErr(nextVal.trim() ? validateLockerNumber(nextVal) : "");
                  }}
                />
                {newErr && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {newErr}
                  </p>
                )}
              </div>
            </div>
            <div className="rev-modal-foot">
              <button
                type="button"
                className="stg-btn-secondary"
                style={{ padding: "8px 14px", fontSize: "0.84rem" }}
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="stg-btn-primary"
                disabled={creatingOne}
                style={{ padding: "8px 18px", fontSize: "0.84rem" }}
              >
                <FaPlus size={12} />
                {creatingOne ? "Adding..." : "Add Locker"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
