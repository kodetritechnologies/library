"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FaArrowLeft,
  FaExclamationCircle,
  FaSave,
} from "react-icons/fa";
import { getLucideIcon, renderLucideIcon } from "@/lib/icons";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

const PLAN_ICONS = [
  "Clock",
  "Sun",
  "CalendarDays",
  "Crown",
  "BookOpen",
  "Armchair",
  "Wifi",
  "Snowflake",
  "VolumeX",
  "Plug",
  "Users",
  "Landmark",
];

export default function PlanEditForm({ id }: { id: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [duration, setDuration] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState("");
  const [icon, setIcon] = useState("Clock");
  const [isBestValue, setIsBestValue] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/plans/${id}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setNotFoundErr(json.message || "Plan not found");
          return;
        }
        const d = json.data || {};
        setName(d.name || "");
        setDuration(d.duration || "");
        setPrice(String(d.price ?? ""));
        setDescription(d.description || "");
        setFeatures(Array.isArray(d.features) ? d.features.join(", ") : "");
        setIcon(d.icon || "Clock");
        setIsBestValue(Boolean(d.isBestValue));
        setIsActive(d.isActive !== false);
      })
      .catch(() => setNotFoundErr("Failed to load plan."))
      .finally(() => setLoading(false));
  }, [id]);

  const validate = (next = { name, duration, price }) => {
    const errs: Record<string, string> = {};
    if (next.name.trim().length < 2) errs.name = "Plan name is required (min 2 chars).";
    if (!next.duration.trim()) errs.duration = "Duration is required (e.g. 1 Month).";
    if (next.price === "" || Number.isNaN(Number(next.price)) || Number(next.price) < 0) {
      errs.price = "Enter a valid non-negative price.";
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
      const res = await fetch(`/api/plans/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          duration: duration.trim(),
          price: Number(price),
          description: description.trim(),
          features,
          icon,
          isBestValue,
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.message || "Failed to update plan");
        return;
      }
      notifySuccess("Plan updated successfully!");
      router.push("/admin/plans");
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
        <div className="stg-card">
          <div className="stg-card-body">
            <p className="d-empty">Loading plan details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (notFoundErr) {
    return (
      <div className="stg-page">
        <div className="stg-card">
          <div className="stg-card-body" style={{ textAlign: "center", padding: 36 }}>
            <p style={{ color: "#991b1b", fontWeight: 600, marginBottom: 14 }}>
              {notFoundErr}
            </p>
            <Link href="/admin/plans" className="stg-btn-secondary" style={{ textDecoration: "none" }}>
              <FaArrowLeft size={12} /> Back to Plans
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form className="stg-page" onSubmit={handleSave} noValidate>
      <div>
        <Link
          href="/admin/plans"
          className="stg-btn-secondary"
          style={{ textDecoration: "none", padding: "7px 14px", fontSize: "0.82rem" }}
        >
          <FaArrowLeft size={11} /> Back to Plans
        </Link>
      </div>

      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            {renderLucideIcon(icon, 22)}
          </div>
          <div>
            <h2 className="stg-hero-title">{name || "Edit Plan"}</h2>
            <p className="stg-hero-sub">
              Update membership pricing, duration, features, and visibility.
            </p>
          </div>
        </div>
        <span className={`stg-status ${isActive ? "stg-status--on" : "stg-status--off"}`}>
          <span className="stg-status-dot" />
          {isActive ? "Active" : "Inactive"}
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>Plan Details</h3>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 600, color: isActive ? "#15803d" : "#991b1b" }}>
              {isActive ? "Active" : "Inactive"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              aria-label="Toggle Plan Status"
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
              <label className="stg-label">Plan Name *</label>
              <input
                className={`stg-input ${errors.name ? "is-error" : ""}`}
                value={name}
                onChange={(e) => {
                  const v = e.target.value;
                  setName(v);
                  setErrors(validate({ name: v, duration, price }));
                }}
              />
              {errors.name && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} /> {errors.name}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Duration *</label>
              <input
                className={`stg-input ${errors.duration ? "is-error" : ""}`}
                placeholder="e.g. 1 Month"
                value={duration}
                onChange={(e) => {
                  const v = e.target.value;
                  setDuration(v);
                  setErrors(validate({ name, duration: v, price }));
                }}
              />
              {errors.duration && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} /> {errors.duration}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Price (₹) *</label>
              <input
                type="number"
                min={0}
                className={`stg-input ${errors.price ? "is-error" : ""}`}
                value={price}
                onChange={(e) => {
                  const v = e.target.value;
                  setPrice(v);
                  setErrors(validate({ name, duration, price: v }));
                }}
              />
              {errors.price && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} /> {errors.price}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Highlight as Best Value?</label>
              <select
                className="stg-select"
                value={isBestValue ? "true" : "false"}
                onChange={(e) => setIsBestValue(e.target.value === "true")}
              >
                <option value="false">No — Standard Plan</option>
                <option value="true">Yes — Show Best Value Badge</option>
              </select>
            </div>

            <div className="stg-field stg-span-2">
              <label className="stg-label">Description</label>
              <input
                className="stg-input"
                placeholder="Short summary for students"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="stg-field stg-span-2">
              <label className="stg-label">Features (comma separated)</label>
              <textarea
                rows={3}
                className="stg-input"
                placeholder="AC Hall, High-Speed Wi-Fi, Reserved Seat, Locker Access"
                value={features}
                onChange={(e) => setFeatures(e.target.value)}
              />
            </div>

            <div className="stg-field stg-span-2">
              <label className="stg-label">Plan Icon</label>
              <div className="fac-picker">
                {PLAN_ICONS.map((iconName) => {
                  const Icon = getLucideIcon(iconName);
                  const selected = icon === iconName;
                  return (
                    <button
                      key={iconName}
                      type="button"
                      className={`fac-picker-btn ${selected ? "active" : ""}`}
                      title={iconName}
                      aria-label={`Select ${iconName} icon`}
                      onClick={() => setIcon(iconName)}
                    >
                      <Icon size={17} />
                      <span>{iconName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="stg-footer" style={{ justifyContent: "flex-end" }}>
        <div className="stg-btn-row">
          <Link href="/admin/plans" className="stg-btn-secondary" style={{ textDecoration: "none" }}>
            Cancel
          </Link>
          <button type="submit" className="stg-btn-primary" disabled={saving}>
            <FaSave size={13} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
