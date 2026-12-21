"use client";

import { useEffect, useState } from "react";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import {
  FaBuilding,
  FaClock,
  FaCog,
  FaEnvelope,
  FaExclamationCircle,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaSave,
} from "react-icons/fa";
import {
  validateGeneralSettings,
  type ValidationErrors,
} from "@/lib/settings-validation";

export default function SettingsManager() {
  const [form, setForm] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((siteJson) => {
        const d = siteJson?.data || {};
        setForm({
          libraryName: d.libraryName || "",
          phone: d.phone || "",
          email: d.email || "",
          address: d.address || "",
          timings: d.timings || "",
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const updateField = (key: string, value: string) => {
    const next = { ...form, [key]: value };
    setForm(next);
    setTouched((prev) => ({ ...prev, [key]: true }));
    const fieldErr = validateGeneralSettings(next, { partial: false })[key];
    setErrors((prev) => {
      const copy = { ...prev };
      if (fieldErr) copy[key] = fieldErr;
      else delete copy[key];
      return copy;
    });
  };

  const handleBlur = (key: string) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    const all = validateGeneralSettings(form);
    setErrors((prev) => {
      const copy = { ...prev };
      if (all[key]) copy[key] = all[key];
      else delete copy[key];
      return copy;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateGeneralSettings(form);
    setTouched({
      libraryName: true,
      phone: true,
      email: true,
      address: true,
      timings: true,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        setErrors({});
        notifySuccess(data.message || "General settings saved!");
      } else {
        if (data.errors) setErrors(data.errors);
        notifyError(data.message || "Failed to save settings");
      }
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const errFor = (key: string) => (touched[key] ? errors[key] : "");

  return (
    <form className="stg-page" onSubmit={handleSave} noValidate>
      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            <FaCog />
          </div>
          <div>
            <h2 className="stg-hero-title">General Library Settings</h2>
            <p className="stg-hero-sub">
              Manage your library name, contact details, location, and operating hours displayed across the site.
            </p>
          </div>
        </div>
        <span className="stg-status stg-status--gold">
          <span className="stg-status-dot" />
          Live on Website
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaBuilding />
            Library Identity & Contact
          </h3>
          <span>Shown in footer, contact page & receipts</span>
        </div>

        <div className="stg-card-body">
          {loading ? (
            <p className="d-empty">Loading general settings...</p>
          ) : (
            <div className="stg-grid">
              <div className="stg-field stg-span-2">
                <label className="stg-label">
                  <span className="stg-label-main">
                    <FaBuilding size={13} />
                    Library Name *
                  </span>
                </label>
                <input
                  className={`stg-input ${errFor("libraryName") ? "is-error" : ""}`}
                  placeholder="Apna Abhyas Indore"
                  value={form.libraryName || ""}
                  onChange={(e) => updateField("libraryName", e.target.value)}
                  onBlur={() => handleBlur("libraryName")}
                />
                {errFor("libraryName") && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("libraryName")}
                  </p>
                )}
              </div>

              <div className="stg-field">
                <label className="stg-label">
                  <span className="stg-label-main">
                    <FaPhoneAlt size={12} />
                    Display Phone *
                  </span>
                </label>
                <input
                  className={`stg-input ${errFor("phone") ? "is-error" : ""}`}
                  placeholder="+91 731 123 4567"
                  value={form.phone || ""}
                  onChange={(e) => updateField("phone", e.target.value)}
                  onBlur={() => handleBlur("phone")}
                />
                {errFor("phone") && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("phone")}
                  </p>
                )}
              </div>

              <div className="stg-field">
                <label className="stg-label">
                  <span className="stg-label-main">
                    <FaEnvelope size={12} />
                    Contact Email *
                  </span>
                </label>
                <input
                  type="email"
                  className={`stg-input ${errFor("email") ? "is-error" : ""}`}
                  placeholder="info@apnaabhyasindore.com"
                  value={form.email || ""}
                  onChange={(e) => updateField("email", e.target.value)}
                  onBlur={() => handleBlur("email")}
                />
                {errFor("email") && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("email")}
                  </p>
                )}
              </div>

              <div className="stg-field stg-span-2">
                <label className="stg-label">
                  <span className="stg-label-main">
                    <FaMapMarkerAlt size={13} />
                    Library Address *
                  </span>
                </label>
                <input
                  className={`stg-input ${errFor("address") ? "is-error" : ""}`}
                  placeholder="Bhawarkua, Indore (M.P.)"
                  value={form.address || ""}
                  onChange={(e) => updateField("address", e.target.value)}
                  onBlur={() => handleBlur("address")}
                />
                {errFor("address") && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("address")}
                  </p>
                )}
              </div>

              <div className="stg-field">
                <label className="stg-label">
                  <span className="stg-label-main">
                    <FaClock size={12} />
                    Opening Hours / Timings *
                  </span>
                </label>
                <input
                  className={`stg-input ${errFor("timings") ? "is-error" : ""}`}
                  placeholder="Open 24x7"
                  value={form.timings || ""}
                  onChange={(e) => updateField("timings", e.target.value)}
                  onBlur={() => handleBlur("timings")}
                />
                {errFor("timings") && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("timings")}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="stg-footer">
        <p className="stg-hint">Changes take effect immediately on the public website.</p>

        <button type="submit" className="stg-btn-primary" disabled={saving || loading}>
          <FaSave size={13} />
          {saving ? "Saving..." : "Save General Settings"}
        </button>
      </div>
    </form>
  );
}
