"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FaExclamationCircle,
  FaExclamationTriangle,
  FaHeadset,
  FaKey,
  FaPaperPlane,
  FaShieldAlt,
  FaTimes,
} from "react-icons/fa";
import Link from "next/link";
import { Pagination } from "@/components/ui";
import type { PaginationMeta } from "@/lib/helpers/paginate";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

interface AssignedLocker {
  _id: string;
  lockerNumber: string;
  depositAmount: number;
  depositStatus: "none" | "paid" | "refunded";
  status: string;
}

interface CabinetLocker {
  _id: string;
  lockerNumber: string;
  status: "available" | "occupied" | "maintenance";
  isMine: boolean;
}

interface OpenRequest {
  _id: string;
  subject: string;
  status: string;
  createdAt: string;
}

const DEFAULT_PAGINATION: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 20,
  totalPages: 1,
  hasPrev: false,
  hasNext: false,
};

const ISSUE_REASONS = [
  "Lost Key",
  "Lock Jammed / Broken",
  "Door / Hinge Issue",
  "Other",
];

export default function StudentLockerCabinet() {
  const [assigned, setAssigned] = useState<AssignedLocker[]>([]);
  const [lockers, setLockers] = useState<CabinetLocker[]>([]);
  const [openRequests, setOpenRequests] = useState<OpenRequest[]>([]);
  const [counts, setCounts] = useState({
    total: 0,
    available: 0,
    occupied: 0,
    maintenance: 0,
  });
  const [filter, setFilter] = useState<"all" | "available" | "occupied" | "maintenance">("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [loading, setLoading] = useState(true);

  // Request locker modal
  const [reqLocker, setReqLocker] = useState<CabinetLocker | null>(null);
  const [reqNote, setReqNote] = useState("");
  const [reqErr, setReqErr] = useState("");
  const [submittingReq, setSubmittingReq] = useState(false);

  // Issue / Lost key modal
  const [issueLocker, setIssueLocker] = useState<AssignedLocker | null>(null);
  const [issueReason, setIssueReason] = useState(ISSUE_REASONS[0]);
  const [issueMsg, setIssueMsg] = useState("");
  const [issueErr, setIssueErr] = useState("");
  const [submittingIssue, setSubmittingIssue] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        count: String(limit),
      });
      if (filter !== "all") qs.set("status", filter);

      const res = await fetch(`/api/lockers/student?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        notifyError(json.message || "Failed to load lockers.");
        return;
      }
      setAssigned(json.assignedLockers || []);
      setLockers(json.lockers || []);
      setOpenRequests(json.openRequests || []);
      if (json.counts) setCounts(json.counts);
      if (json.pagination) setPagination(json.pagination);
    } catch {
      notifyError("Network error while loading lockers.");
    } finally {
      setLoading(false);
    }
  }, [page, limit, filter]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load().catch(() => {});
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqLocker) return;
    setReqErr("");
    setSubmittingReq(true);
    try {
      const res = await fetch("/api/lockers/student/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "request",
          lockerNumber: reqLocker.lockerNumber,
          message: reqNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 400 || res.status === 409) {
          setReqErr(data.message || "Could not submit request.");
          return;
        }
        notifyError(data.message || "Request failed.");
        return;
      }
      notifySuccess(data.message || "Locker request sent!");
      setReqLocker(null);
      setReqNote("");
      load();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueLocker) return;
    if (issueMsg.trim().length < 5) {
      setIssueErr("Please describe the issue (at least 5 characters).");
      return;
    }
    setIssueErr("");
    setSubmittingIssue(true);
    try {
      const res = await fetch("/api/lockers/student/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "issue",
          lockerNumber: issueLocker.lockerNumber,
          reason: issueReason,
          message: issueMsg.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 400 || res.status === 403) {
          setIssueErr(data.message || "Could not submit issue report.");
          return;
        }
        notifyError(data.message || "Failed to report issue.");
        return;
      }
      notifySuccess(data.message || "Issue reported!");
      setIssueLocker(null);
      setIssueMsg("");
      load();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSubmittingIssue(false);
    }
  };

  return (
    <div className="stg-page" style={{ maxWidth: 1080 }}>
      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            <FaKey />
          </div>
          <div>
            <h2 className="stg-hero-title">My Locker</h2>
            <p className="stg-hero-sub">
              {assigned.length > 0
                ? "View your assigned locker, deposit details, or report a key/lock issue."
                : "Click any green open locker door below to send a booking request directly to reception."}
            </p>
          </div>
        </div>
        <span
          className={`stg-status ${
            assigned.length > 0 ? "stg-status--on" : "stg-status--gold"
          }`}
        >
          <span className="stg-status-dot" />
          {assigned.length > 0
            ? `${assigned.length} Assigned`
            : `${counts.available} Available`}
        </span>
      </div>

      {/* Assigned Locker Summary */}
      {assigned.length > 0 ? (
        <div className="stg-card">
          <div className="stg-card-head">
            <h3>
              <FaKey />
              Your Assigned Locker{assigned.length > 1 ? "s" : ""}
            </h3>
            <span>Refundable deposit at reception</span>
          </div>
          <div className="stg-card-body">
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  assigned.length === 1
                    ? "1fr"
                    : "repeat(auto-fit, minmax(320px, 1fr))",
                gap: 14,
              }}
            >
              {assigned.map((locker) => (
                <div
                  key={locker._id}
                  style={{
                    padding: "18px 20px",
                    borderRadius: 14,
                    border: "1px solid #e4d2b4",
                    background:
                      "linear-gradient(135deg, #fffdf8 0%, #fbf2e1 100%)",
                    boxShadow: "0 4px 14px rgba(90, 11, 13, 0.05)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 16,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        background:
                          "linear-gradient(135deg, #6e0f13 0%, #440709 100%)",
                        color: "#f4c978",
                        display: "grid",
                        placeItems: "center",
                        flexShrink: 0,
                        boxShadow: "0 4px 10px rgba(68, 7, 9, 0.22)",
                      }}
                    >
                      <FaKey size={19} />
                    </div>

                    <div>
                      <div
                        style={{
                          fontSize: "0.72rem",
                          fontWeight: 600,
                          letterSpacing: "0.04em",
                          textTransform: "uppercase",
                          color: "#8b7263",
                          marginBottom: 2,
                        }}
                      >
                        Assigned Locker
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          flexWrap: "wrap",
                        }}
                      >
                        <strong
                          style={{
                            fontSize: "1.45rem",
                            lineHeight: 1.1,
                            color: "#4a080b",
                            letterSpacing: "0.02em",
                          }}
                        >
                          {locker.lockerNumber}
                        </strong>
                        <span className="cust-kyc cust-kyc--verified">
                          Your Locker
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: "0.81rem",
                          color: "#6e584a",
                          marginTop: 4,
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <FaShieldAlt size={11} style={{ color: "#b47d1e" }} />
                        <span>
                          {locker.depositAmount > 0
                            ? `Deposit: ₹${locker.depositAmount.toLocaleString("en-IN")} (${locker.depositStatus || "paid"})`
                            : "Key Active · No pending deposit"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="stg-btn-secondary"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 7,
                      padding: "9px 16px",
                      fontSize: "0.82rem",
                      whiteSpace: "nowrap",
                      borderColor: "#d9c29f",
                      background: "#fff",
                      color: "#5a0b0d",
                    }}
                    onClick={() => {
                      setIssueLocker(locker);
                      setIssueReason(ISSUE_REASONS[0]);
                      setIssueMsg("");
                      setIssueErr("");
                    }}
                  >
                    <FaExclamationTriangle size={12} style={{ color: "#b45309" }} />
                    Report Issue / Lost Key
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="stg-card">
          <div
            className="stg-card-body"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 14,
            }}
          >
            <div>
              <strong style={{ color: "#3d2219", fontSize: "1rem" }}>
                No Locker Assigned Yet
              </strong>
              <p style={{ margin: "4px 0 0", fontSize: "0.86rem", color: "#6e584a" }}>
                {counts.available > 0
                  ? `${counts.available} green lockers are open. Click any green door below to request it directly.`
                  : "All lockers are currently occupied. Send a waitlist enquiry to support."}
              </p>
            </div>
            <Link
              href="/dashboard/support"
              className="stg-btn-secondary"
              style={{ textDecoration: "none" }}
            >
              <FaHeadset size={13} />
              Contact Support
            </Link>
          </div>
        </div>
      )}

      {/* Pending Locker Requests / Issues */}
      {openRequests.length > 0 && (
        <div className="stg-card">
          <div className="stg-card-head">
            <h3>
              <FaHeadset />
              Active Requests & Reports
            </h3>
            <Link
              href="/dashboard/support"
              style={{ fontSize: "0.8rem", color: "#5c0b0e", fontWeight: 600 }}
            >
              View in Support →
            </Link>
          </div>
          <div className="stg-card-body" style={{ display: "grid", gap: 8 }}>
            {openRequests.map((r) => (
              <div
                key={r._id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "#fffaf2",
                  border: "1px solid #ece0cc",
                  gap: 10,
                }}
              >
                <span style={{ fontSize: "0.86rem", fontWeight: 600, color: "#3d2219" }}>
                  {r.subject}
                </span>
                <span className="d-badge warn">
                  {r.status === "in_progress" ? "In Progress" : "Pending"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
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
      </div>

      {/* Realistic Physical Locker Cabinet Map (Paginated) */}
      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaKey />
            Library Locker Cabinet
            <span className="gal-cat-count">{pagination.total}</span>
          </h3>
          <div className="lk-legend">
            <span className="lk-legend-item">
              <span className="lk-swatch mine" /> Yours
            </span>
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
            <p className="d-empty">No lockers match this filter.</p>
          ) : (
            <div className="lk-cabinet">
              {lockers.map((locker) => {
                const canRequest =
                  assigned.length === 0 && locker.status === "available";
                const tone = locker.isMine
                  ? "is-mine"
                  : locker.status === "available"
                    ? "is-available"
                    : locker.status === "occupied"
                      ? "is-occupied"
                      : "is-maintenance";

                const inner = (
                  <>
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
                        {locker.isMine
                          ? "Yours"
                          : locker.status === "available"
                            ? canRequest
                              ? "Request"
                              : "Open"
                            : locker.status === "occupied"
                              ? "In Use"
                              : "Repair"}
                      </span>
                    </div>
                  </>
                );

                if (canRequest) {
                  return (
                    <button
                      key={locker._id}
                      type="button"
                      className={`lk-door ${tone}`}
                      style={{ cursor: "pointer", fontFamily: "inherit", width: "100%" }}
                      title={`Request Locker ${locker.lockerNumber}`}
                      onClick={() => {
                        setReqLocker(locker);
                        setReqNote("");
                        setReqErr("");
                      }}
                    >
                      {inner}
                    </button>
                  );
                }

                if (locker.isMine) {
                  return (
                    <button
                      key={locker._id}
                      type="button"
                      className={`lk-door ${tone}`}
                      style={{ cursor: "pointer", fontFamily: "inherit", width: "100%" }}
                      title={`Report issue for ${locker.lockerNumber}`}
                      onClick={() => {
                        const mineObj = assigned.find(
                          (a) => a.lockerNumber === locker.lockerNumber
                        );
                        if (mineObj) {
                          setIssueLocker(mineObj);
                          setIssueReason(ISSUE_REASONS[0]);
                          setIssueMsg("");
                          setIssueErr("");
                        }
                      }}
                    >
                      {inner}
                    </button>
                  );
                }

                return (
                  <div key={locker._id} className={`lk-door ${tone}`}>
                    {inner}
                  </div>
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

      {/* Direct Locker Request Modal */}
      {reqLocker && (
        <div
          className="rev-modal-overlay"
          onClick={() => setReqLocker(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Request Locker ${reqLocker.lockerNumber}`}
        >
          <form
            className="rev-modal"
            style={{ maxWidth: 440 }}
            onSubmit={handleRequestSubmit}
            noValidate
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rev-modal-head">
              <strong style={{ color: "#3d2219", fontSize: "1.02rem" }}>
                Request Locker {reqLocker.lockerNumber}
              </strong>
              <button
                type="button"
                className="cust-btn cust-btn--delete cust-icon-btn"
                aria-label="Close modal"
                onClick={() => setReqLocker(null)}
              >
                <FaTimes size={13} />
              </button>
            </div>
            <div style={{ padding: "18px 22px", display: "grid", gap: 12 }}>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#6e584a" }}>
                Your request will be sent to reception. Once approved and deposit is paid, this locker will be assigned to your account.
              </p>
              <div className="stg-field">
                <label className="stg-label">Note (Optional)</label>
                <textarea
                  className={`stg-input ${reqErr ? "is-error" : ""}`}
                  rows={3}
                  placeholder="Preferred start date or any remark..."
                  value={reqNote}
                  onChange={(e) => {
                    setReqNote(e.target.value);
                    setReqErr("");
                  }}
                />
                {reqErr && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {reqErr}
                  </p>
                )}
              </div>
            </div>
            <div className="rev-modal-foot">
              <button
                type="button"
                className="stg-btn-secondary"
                onClick={() => setReqLocker(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="stg-btn-primary"
                disabled={submittingReq}
              >
                <FaPaperPlane size={12} />
                {submittingReq ? "Sending..." : "Send Request"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lost Key / Maintenance Report Modal */}
      {issueLocker && (
        <div
          className="rev-modal-overlay"
          onClick={() => setIssueLocker(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Report issue for ${issueLocker.lockerNumber}`}
        >
          <form
            className="rev-modal"
            style={{ maxWidth: 460 }}
            onSubmit={handleIssueSubmit}
            noValidate
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rev-modal-head">
              <strong style={{ color: "#3d2219", fontSize: "1.02rem" }}>
                Report Issue — Locker {issueLocker.lockerNumber}
              </strong>
              <button
                type="button"
                className="cust-btn cust-btn--delete cust-icon-btn"
                aria-label="Close modal"
                onClick={() => setIssueLocker(null)}
              >
                <FaTimes size={13} />
              </button>
            </div>
            <div style={{ padding: "18px 22px", display: "grid", gap: 14 }}>
              <div className="stg-field">
                <label className="stg-label">Issue Type</label>
                <select
                  className="stg-select"
                  value={issueReason}
                  onChange={(e) => setIssueReason(e.target.value)}
                >
                  {ISSUE_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="stg-field">
                <label className="stg-label">Describe the Issue *</label>
                <textarea
                  className={`stg-input ${issueErr ? "is-error" : ""}`}
                  rows={3}
                  placeholder="Tell reception what happened (e.g. key misplaced near reading hall)..."
                  value={issueMsg}
                  onChange={(e) => {
                    setIssueMsg(e.target.value);
                    if (e.target.value.trim().length >= 5) setIssueErr("");
                  }}
                />
                {issueErr && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {issueErr}
                  </p>
                )}
              </div>
            </div>
            <div className="rev-modal-foot">
              <button
                type="button"
                className="stg-btn-secondary"
                onClick={() => setIssueLocker(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="stg-btn-primary"
                disabled={submittingIssue}
              >
                <FaPaperPlane size={12} />
                {submittingIssue ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
