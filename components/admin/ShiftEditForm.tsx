"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaArrowLeft, FaClock, FaExclamationCircle, FaSave } from "react-icons/fa";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

export default function ShiftEditForm({ id }: { id: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [priceMultiplier, setPriceMultiplier] = useState("1");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/shifts/${id}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setNotFoundErr(json.message || "Shift not found");
          return;
        }
        const d = json.data || {};
        setName(d.name || "");
        setStartTime(d.startTime || "");
        setEndTime(d.endTime || "");
        setPriceMultiplier(String(d.priceMultiplier ?? 1));
        setIsActive(d.isActive !== false);
      })
      .catch(() => setNotFoundErr("Failed to load shift."))
      .finally(() => setLoading(false));
  }, [id]);

  const validate = (next = { name, startTime, endTime, priceMultiplier }) => {
    const errs: Record<string, string> = {};
    if (next.name.trim().length < 2) errs.name = "Shift name is required.";
    if (!next.startTime.trim()) errs.startTime = "Start time is required.";
    if (!next.endTime.trim()) errs.endTime = "End time is required.";
    if (Number.isNaN(Number(next.priceMultiplier)) || Number(next.priceMultiplier) < 0) {
      errs.priceMultiplier = "Enter a valid non-negative multiplier.";
    }
    return errs;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/shifts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          startTime: startTime.trim(),
          endTime: endTime.trim(),
          priceMultiplier: Number(priceMultiplier) || 1,
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.message || "Failed to update shift");
        return;
      }
      notifySuccess("Shift updated successfully!");
      router.push("/admin/shifts");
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
        <div className="stg-card"><div className="stg-card-body"><p className="d-empty">Loading shift...</p></div></div>
      </div>
    );
  }

  if (notFoundErr) {
    return (
      <div className="stg-page">
        <div className="stg-card">
          <div className="stg-card-body" style={{ textAlign: "center", padding: 36 }}>
            <p style={{ color: "#991b1b", fontWeight: 600, marginBottom: 14 }}>{notFoundErr}</p>
            <Link href="/admin/shifts" className="stg-btn-secondary" style={{ textDecoration: "none" }}>
              <FaArrowLeft size={12} /> Back to Shifts
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form className="stg-page" onSubmit={handleSave} noValidate>
      <div>
        <Link href="/admin/shifts" className="stg-btn-secondary" style={{ textDecoration: "none", padding: "7px 14px", fontSize: "0.82rem" }}>
          <FaArrowLeft size={11} /> Back to Shifts
        </Link>
      </div>

      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon"><FaClock /></div>
          <div>
            <h2 className="stg-hero-title">{name || "Edit Shift"}</h2>
            <p className="stg-hero-sub">Update shift timings, pricing multiplier, and availability.</p>
          </div>
        </div>
        <span className={`stg-status ${isActive ? "stg-status--on" : "stg-status--off"}`}>
          <span className="stg-status-dot" />
          {isActive ? "Active" : "Inactive"}
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>Shift Timings</h3>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 600, color: isActive ? "#15803d" : "#991b1b" }}>
              {isActive ? "Active" : "Inactive"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              aria-label="Toggle Shift Status"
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
              <label className="stg-label">Shift Name *</label>
              <input
                className={`stg-input ${errors.name ? "is-error" : ""}`}
                value={name}
                onChange={(e) => {
                  const v = e.target.value;
                  setName(v);
                  setErrors(validate({ name: v, startTime, endTime, priceMultiplier }));
                }}
              />
              {errors.name && <p className="stg-field-error"><FaExclamationCircle size={11} /> {errors.name}</p>}
            </div>

            <div className="stg-field">
              <label className="stg-label">Price Multiplier</label>
              <input
                type="number"
                step="0.1"
                min={0}
                className={`stg-input ${errors.priceMultiplier ? "is-error" : ""}`}
                value={priceMultiplier}
                onChange={(e) => {
                  const v = e.target.value;
                  setPriceMultiplier(v);
                  setErrors(validate({ name, startTime, endTime, priceMultiplier: v }));
                }}
              />
              {errors.priceMultiplier && <p className="stg-field-error"><FaExclamationCircle size={11} /> {errors.priceMultiplier}</p>}
            </div>

            <div className="stg-field">
              <label className="stg-label">Start Time *</label>
              <input
                className={`stg-input ${errors.startTime ? "is-error" : ""}`}
                placeholder="06:00 AM"
                value={startTime}
                onChange={(e) => {
                  const v = e.target.value;
                  setStartTime(v);
                  setErrors(validate({ name, startTime: v, endTime, priceMultiplier }));
                }}
              />
              {errors.startTime && <p className="stg-field-error"><FaExclamationCircle size={11} /> {errors.startTime}</p>}
            </div>

            <div className="stg-field">
              <label className="stg-label">End Time *</label>
              <input
                className={`stg-input ${errors.endTime ? "is-error" : ""}`}
                placeholder="02:00 PM"
                value={endTime}
                onChange={(e) => {
                  const v = e.target.value;
                  setEndTime(v);
                  setErrors(validate({ name, startTime, endTime: v, priceMultiplier }));
                }}
              />
              {errors.endTime && <p className="stg-field-error"><FaExclamationCircle size={11} /> {errors.endTime}</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="stg-footer" style={{ justifyContent: "flex-end" }}>
        <div className="stg-btn-row">
          <Link href="/admin/shifts" className="stg-btn-secondary" style={{ textDecoration: "none" }}>Cancel</Link>
          <button type="submit" className="stg-btn-primary" disabled={saving}>
            <FaSave size={13} /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
