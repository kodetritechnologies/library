"use client";

import { useCallback, useEffect, useState } from "react";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import { Badge, Pagination, Table } from "@/components/ui";
import AdminModal from "./AdminModal";
import type { PaginationMeta } from "@/lib/helpers/paginate";
import {
  FaExclamationCircle,
  FaUserPlus,
  FaUsers,
  FaUserShield,
} from "react-icons/fa";
import {
  validateStaffAccount,
  type ValidationErrors,
} from "@/lib/settings-validation";

interface StaffRow {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "staff";
  isActive: boolean;
}

const EMPTY_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
  hasPrev: false,
  hasNext: false,
};

export default function StaffManager() {
  const [rows, setRows] = useState<StaffRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(EMPTY_PAGINATION);
  const [activeTotal, setActiveTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loadingList, setLoadingList] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  const load = useCallback(
    async (targetPage = page, targetLimit = limit) => {
      setLoadingList(true);
      try {
        const res = await fetch(
          `/api/admin/staff?page=${targetPage}&limit=${targetLimit}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (res.ok) {
          setRows(json?.data || []);
          if (json?.pagination) setPagination(json.pagination);
          if (typeof json?.activeTotal === "number") setActiveTotal(json.activeTotal);
        }
      } finally {
        setLoadingList(false);
      }
    },
    [page, limit]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      void load(page, limit).catch(() => {});
    }, 0);
    return () => clearTimeout(t);
  }, [load, page, limit]);

  const runLiveValidation = (
    next: { name: string; email: string; role: "staff" | "admin" },
    markKey?: string
  ) => {
    if (markKey) setTouched((prev) => ({ ...prev, [markKey]: true }));
    setErrors(validateStaffAccount(next));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { name, email, role };
    const validationErrors = validateStaffAccount(payload);
    setTouched({ name: true, email: true, role: true });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        notifyError(data.message || "Failed to create account");
      } else {
        setErrors({});
        setTouched({});
        notifySuccess(data.message || "Account created! User can now sign in via Email OTP.");
        setName("");
        setEmail("");
        setRole("staff");
        setShowAddModal(false);
        setPage(1);
        load(1, limit);
      }
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (row: StaffRow) => {
    const currentlyActive = row.isActive !== false;
    setTogglingId(row._id);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row._id, isActive: !currentlyActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.message || "Update failed");
      } else {
        const nextActive = data?.data?.isActive !== false;
        setRows((prev) =>
          prev.map((r) => (r._id === row._id ? { ...r, isActive: nextActive } : r))
        );
        setActiveTotal((prev) => (nextActive ? prev + 1 : Math.max(0, prev - 1)));
        notifySuccess(
          nextActive ? `${row.name} activated.` : `${row.name} deactivated.`
        );
      }
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setTogglingId(null);
    }
  };

  const errFor = (key: string) => (touched[key] ? errors[key] : "");

  return (
    <div className="stg-page">
      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            <FaUserShield />
          </div>
          <div>
            <h2 className="stg-hero-title">Staff & Receptionist Accounts</h2>
            <p className="stg-hero-sub">
              Create passwordless role-based accounts. Staff & admins sign in using a 6-digit Email OTP.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span className="stg-status stg-status--on">
            <span className="stg-status-dot" />
            OTP Login • {activeTotal} Active
          </span>
          <button
            type="button"
            className="stg-btn-primary"
            style={{ padding: "8px 14px", fontSize: "0.84rem" }}
            onClick={() => {
              setErrors({});
              setTouched({});
              setShowAddModal(true);
            }}
          >
            <FaUserPlus size={12} />
            Add Account
          </button>
        </div>
      </div>

      <AdminModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Account"
        subtitle="Passwordless OTP login — no password required"
        maxWidth={560}
      >
        <form onSubmit={handleCreate} noValidate>
          <div style={{ display: "grid", gap: 14 }}>
            <div className="stg-field">
              <label className="stg-label">Full Name *</label>
              <input
                className={`stg-input ${errFor("name") ? "is-error" : ""}`}
                placeholder="e.g. Reception Desk"
                value={name}
                onChange={(e) => {
                  const v = e.target.value;
                  setName(v);
                  runLiveValidation({ name: v, email, role }, "name");
                }}
                onBlur={() => runLiveValidation({ name, email, role }, "name")}
              />
              {errFor("name") && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errFor("name")}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Login Email (for OTP) *</label>
              <input
                type="email"
                className={`stg-input ${errFor("email") ? "is-error" : ""}`}
                placeholder="staff@apnaabhyasindore.com"
                value={email}
                onChange={(e) => {
                  const v = e.target.value;
                  setEmail(v);
                  runLiveValidation({ name, email: v, role }, "email");
                }}
                onBlur={() => runLiveValidation({ name, email, role }, "email")}
              />
              {errFor("email") && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errFor("email")}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Account Role</label>
              <select
                className="stg-select"
                value={role}
                onChange={(e) => {
                  const v = e.target.value as "staff" | "admin";
                  setRole(v);
                  runLiveValidation({ name, email, role: v }, "role");
                }}
              >
                <option value="staff">Staff / Receptionist</option>
                <option value="admin">Full Admin</option>
              </select>
            </div>
          </div>

          <p className="stg-hint" style={{ marginTop: 12 }}>
            Users enter their email on <code>/admin/login</code> and verify via a 6-digit OTP.
          </p>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 16,
              paddingTop: 14,
              borderTop: "1px solid #efe4d7",
            }}
          >
            <button
              type="button"
              className="btn sm ghost"
              onClick={() => setShowAddModal(false)}
            >
              Cancel
            </button>
            <button type="submit" className="stg-btn-primary" disabled={saving}>
              <FaUserPlus size={13} />
              {saving ? "Creating..." : "Add Account"}
            </button>
          </div>
        </form>
      </AdminModal>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaUsers />
            Existing Accounts
          </h3>
          <span>{pagination.total} total</span>
        </div>

        <div className="stg-card-body">
          {loadingList && rows.length === 0 ? (
            <p className="d-empty">Loading accounts...</p>
          ) : (
            <Table
              rows={rows}
              empty="No staff accounts found."
              cols={[
                { h: "Name", r: (x) => <strong>{x.name}</strong> },
                { h: "Email", r: (x) => x.email },
                { h: "Role", r: (x) => <Badge text={x.role === "admin" ? "Admin" : "Staff"} /> },
                { h: "Status", r: (x) => <Badge text={x.isActive !== false ? "Active" : "Inactive"} /> },
                {
                  h: "Action",
                  r: (x) => {
                    const active = x.isActive !== false;
                    const busy = togglingId === x._id;
                    return (
                      <button
                        type="button"
                        className="stg-btn-secondary"
                        disabled={busy}
                        style={{
                          padding: "6px 12px",
                          fontSize: "0.8rem",
                          opacity: busy ? 0.65 : 1,
                          color: active ? "#991b1b" : "#15803d",
                          borderColor: active ? "#fecaca" : "#bbf7d0",
                          background: active ? "#fef2f2" : "#f0fdf4",
                        }}
                        onClick={() => toggleActive(x)}
                      >
                        {busy ? "Updating..." : active ? "Deactivate" : "Activate"}
                      </button>
                    );
                  },
                },
              ]}
            />
          )}

          <Pagination
            pagination={pagination}
            loading={loadingList}
            onPageChange={(nextPage) => setPage(nextPage)}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </div>
      </div>
    </div>
  );
}
