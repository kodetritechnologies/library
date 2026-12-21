"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaArrowLeft, FaBullhorn, FaExclamationCircle, FaSave } from "react-icons/fa";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

export default function NoticeEditForm({ id }: { id: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState<"normal" | "important">("normal");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/notices/${id}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setNotFoundErr(json.message || "Notice not found");
          return;
        }
        const d = json.data || {};
        setTitle(d.title || "");
        setMessage(d.message || "");
        setPriority(d.priority === "important" ? "important" : "normal");
        setIsActive(d.isActive !== false);
      })
      .catch(() => setNotFoundErr("Failed to load notice."))
      .finally(() => setLoading(false));
  }, [id]);

  const validate = (next = { title, message }) => {
    const errs: Record<string, string> = {};
    if (next.title.trim().length < 2) errs.title = "Title is required (min 2 chars).";
    if (next.message.trim().length < 5) errs.message = "Message must be at least 5 characters.";
    return errs;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/notices/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          priority,
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.message || "Failed to update notice");
        return;
      }
      notifySuccess("Notice updated successfully!");
      router.push("/admin/notices");
      router.refresh();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="stg-page">
        <div className="stg-card"><div className="stg-card-body"><p className="d-empty">Loading notice...</p></div></div>
      </div>
    );
  }

  if (notFoundErr) {
    return (
      <div className="stg-page">
        <div className="stg-card">
          <div className="stg-card-body" style={{ textAlign: "center", padding: 36 }}>
            <p style={{ color: "#991b1b", fontWeight: 600, marginBottom: 14 }}>{notFoundErr}</p>
            <Link href="/admin/notices" className="stg-btn-secondary" style={{ textDecoration: "none" }}>
              <FaArrowLeft size={12} /> Back to Notices
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form className="stg-page" onSubmit={handleSave} noValidate>
      <div>
        <Link href="/admin/notices" className="stg-btn-secondary" style={{ textDecoration: "none", padding: "7px 14px", fontSize: "0.82rem" }}>
          <FaArrowLeft size={11} /> Back to Notices
        </Link>
      </div>

      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon"><FaBullhorn /></div>
          <div>
            <h2 className="stg-hero-title">{title || "Edit Notice"}</h2>
            <p className="stg-hero-sub">Update notice board announcement, priority, and visibility.</p>
          </div>
        </div>
        <span className={`stg-status ${isActive ? "stg-status--on" : "stg-status--off"}`}>
          <span className="stg-status-dot" />
          {isActive ? "Visible" : "Hidden"}
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>Notice Content</h3>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 600, color: isActive ? "#15803d" : "#991b1b" }}>
              {isActive ? "Active" : "Inactive"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              aria-label="Toggle Notice Status"
              className={`stg-switch ${isActive ? "on" : ""}`}
              onClick={() => setIsActive((v) => !v)}
            >
              <span className="stg-switch-thumb" />
            </button>
          </div>
        </div>

        <div className="stg-card-body">
          <div className="stg-grid">
            <div className="stg-field">
              <label className="stg-label">Notice Title *</label>
              <input
                className={`stg-input ${errors.title ? "is-error" : ""}`}
                value={title}
                onChange={(e) => {
                  const v = e.target.value;
                  setTitle(v);
                  setErrors(validate({ title: v, message }));
                }}
              />
              {errors.title && <p className="stg-field-error"><FaExclamationCircle size={11} /> {errors.title}</p>}
            </div>

            <div className="stg-field">
              <label className="stg-label">Priority</label>
              <select
                className="stg-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as "normal" | "important")}
              >
                <option value="normal">Normal</option>
                <option value="important">Important (Highlighted)</option>
              </select>
            </div>

            <div className="stg-field stg-span-2">
              <label className="stg-label">Message *</label>
              <textarea
                rows={4}
                className={`stg-input ${errors.message ? "is-error" : ""}`}
                value={message}
                onChange={(e) => {
                  const v = e.target.value;
                  setMessage(v);
                  setErrors(validate({ title, message: v }));
                }}
              />
              {errors.message && <p className="stg-field-error"><FaExclamationCircle size={11} /> {errors.message}</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="stg-footer" style={{ justifyContent: "flex-end" }}>
        <div className="stg-btn-row">
          <Link href="/admin/notices" className="stg-btn-secondary" style={{ textDecoration: "none" }}>Cancel</Link>
          <button type="submit" className="stg-btn-primary" disabled={saving}>
            <FaSave size={13} /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
