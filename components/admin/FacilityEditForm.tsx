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
import {
  validateFacilityItem,
  type ValidationErrors,
} from "@/lib/settings-validation";

const FACILITY_ICONS = [
  "Clock",
  "Wifi",
  "Snowflake",
  "Armchair",
  "BookOpen",
  "VolumeX",
  "Plug",
  "Users",
  "Sun",
  "Crown",
  "Landmark",
];

export default function FacilityEditForm({ id }: { id: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("Clock");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/facilities/${id}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setNotFoundErr(json.message || "Facility not found");
          return;
        }
        const d = json.data || {};
        setName(d.name || "");
        setDescription(d.description || "");
        setIcon(d.icon || "Clock");
        setIsActive(d.isActive !== false);
      })
      .catch(() => setNotFoundErr("Failed to load facility details."))
      .finally(() => setLoading(false));
  }, [id]);

  const runLive = (next: { name: string; description: string; icon: string }, key?: string) => {
    if (key) setTouched((prev) => ({ ...prev, [key]: true }));
    setErrors(validateFacilityItem(next));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateFacilityItem({ name, description, icon });
    setTouched({ name: true, description: true });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/facilities/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          icon,
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        notifyError(data.message || "Failed to update facility");
        return;
      }
      notifySuccess(data.message || "Facility updated successfully!");
      router.push("/admin/facilities");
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
            <p className="d-empty">Loading facility details...</p>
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
            <Link href="/admin/facilities" className="stg-btn-secondary" style={{ textDecoration: "none" }}>
              <FaArrowLeft size={12} /> Back to Facilities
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
          href="/admin/facilities"
          className="stg-btn-secondary"
          style={{ textDecoration: "none", padding: "7px 14px", fontSize: "0.82rem" }}
        >
          <FaArrowLeft size={11} /> Back to Facilities
        </Link>
      </div>

      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            {renderLucideIcon(icon, 22)}
          </div>
          <div>
            <h2 className="stg-hero-title">{name || "Edit Facility"}</h2>
            <p className="stg-hero-sub">
              Update facility name, description, icon, and visibility on the website.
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
          <h3>Facility Details</h3>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 600, color: isActive ? "#15803d" : "#991b1b" }}>
              {isActive ? "Active" : "Inactive"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              aria-label="Toggle Facility Status"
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
              <label className="stg-label">Facility Name *</label>
              <input
                className={`stg-input ${touched.name && errors.name ? "is-error" : ""}`}
                placeholder="e.g. High-Speed Wi-Fi"
                value={name}
                onChange={(e) => {
                  const v = e.target.value;
                  setName(v);
                  runLive({ name: v, description, icon }, "name");
                }}
                onBlur={() => runLive({ name, description, icon }, "name")}
              />
              {touched.name && errors.name && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errors.name}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Description *</label>
              <input
                className={`stg-input ${touched.description && errors.description ? "is-error" : ""}`}
                placeholder="Short description of this facility"
                value={description}
                onChange={(e) => {
                  const v = e.target.value;
                  setDescription(v);
                  runLive({ name, description: v, icon }, "description");
                }}
                onBlur={() => runLive({ name, description, icon }, "description")}
              />
              {touched.description && errors.description && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errors.description}
                </p>
              )}
            </div>

            <div className="stg-field stg-span-2">
              <label className="stg-label">Choose Icon</label>
              <div className="fac-picker">
                {FACILITY_ICONS.map((iconName) => {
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
          <Link
            href="/admin/facilities"
            className="stg-btn-secondary"
            style={{ textDecoration: "none" }}
          >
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
