"use client";

import { useEffect, useState } from "react";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import {
  FaCheck,
  FaExclamationCircle,
  FaKey,
  FaSave,
  FaShieldAlt,
  FaWhatsapp,
} from "react-icons/fa";
import {
  validateWhatsAppSettings,
  type ValidationErrors,
} from "@/lib/settings-validation";

export default function WhatsAppSettingsManager() {
  const [waForm, setWaForm] = useState({
    isActive: false,
    phoneNumberId: "",
    accessToken: "",
  });
  const [waTokenSet, setWaTokenSet] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/whatsapp-settings")
      .then((r) => r.json())
      .then((waJson) => {
        if (waJson?.data) {
          setWaForm({
            isActive: Boolean(waJson.data.isActive),
            phoneNumberId: waJson.data.phoneNumberId || "",
            accessToken: "",
          });
          setWaTokenSet(Boolean(waJson.data.accessTokenSet));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const runLiveValidation = (next: typeof waForm, markKey?: string) => {
    if (markKey) setTouched((prev) => ({ ...prev, [markKey]: true }));
    const all = validateWhatsAppSettings(next, { tokenAlreadySet: waTokenSet });
    setErrors(all);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateWhatsAppSettings(waForm, {
      tokenAlreadySet: waTokenSet,
    });
    setTouched({ phoneNumberId: true, accessToken: true });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/whatsapp-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(waForm),
      });
      const data = await res.json();
      if (res.ok) {
        setErrors({});
        notifySuccess(data.message || "WhatsApp settings saved!");
        if (waForm.accessToken) setWaTokenSet(true);
        setWaForm((prev) => ({ ...prev, accessToken: "" }));
      } else {
        if (data.errors) setErrors(data.errors);
        notifyError(data.message || "Failed to save WhatsApp settings");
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
            <FaWhatsapp />
          </div>
          <div>
            <h2 className="stg-hero-title">WhatsApp Business Cloud API</h2>
            <p className="stg-hero-sub">
              Configure Meta Cloud API credentials for automated booking alerts and expiry reminders.
            </p>
          </div>
        </div>
        <span className={`stg-status ${waForm.isActive ? "stg-status--on" : "stg-status--off"}`}>
          <span className="stg-status-dot" />
          {waForm.isActive ? "Cloud API Enabled" : "Disabled (wa.me fallback)"}
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaShieldAlt />
            API Mode & Meta Credentials
          </h3>
          <span>Encrypted & stored securely in database</span>
        </div>

        <div className="stg-card-body">
          {loading ? (
            <p className="d-empty">Loading WhatsApp API settings...</p>
          ) : (
            <div className="stg-grid">
              <div className="stg-field stg-span-2">
                <label className="stg-label">WhatsApp API Status</label>
                <select
                  className="stg-select"
                  value={waForm.isActive ? "true" : "false"}
                  onChange={(e) => {
                    const next = { ...waForm, isActive: e.target.value === "true" };
                    setWaForm(next);
                    runLiveValidation(next);
                  }}
                >
                  <option value="false">Disabled — Use wa.me direct link fallback</option>
                  <option value="true">Enabled — Send via Meta Cloud API</option>
                </select>
              </div>

              <div className="stg-field">
                <label className="stg-label">
                  <span className="stg-label-main">
                    Phone Number ID {waForm.isActive ? "*" : ""}
                  </span>
                </label>
                <input
                  className={`stg-input ${errFor("phoneNumberId") ? "is-error" : ""}`}
                  placeholder="e.g. 123456789012345"
                  value={waForm.phoneNumberId}
                  onChange={(e) => {
                    const next = { ...waForm, phoneNumberId: e.target.value };
                    setWaForm(next);
                    runLiveValidation(next, "phoneNumberId");
                  }}
                  onBlur={() => runLiveValidation(waForm, "phoneNumberId")}
                />
                {errFor("phoneNumberId") ? (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("phoneNumberId")}
                  </p>
                ) : (
                  <p className="stg-hint">Found in Meta Developer Portal → WhatsApp → API Setup.</p>
                )}
              </div>

              <div className="stg-field">
                <label className="stg-label">
                  <span className="stg-label-main">
                    <FaKey size={12} />
                    Permanent Access Token {waForm.isActive && !waTokenSet ? "*" : ""}
                  </span>
                  {waTokenSet && (
                    <span className="stg-saved-pill">
                      <FaCheck size={9} /> Saved
                    </span>
                  )}
                </label>
                <input
                  type="password"
                  className={`stg-input ${errFor("accessToken") ? "is-error" : ""}`}
                  placeholder="Leave blank to keep existing token"
                  value={waForm.accessToken}
                  onChange={(e) => {
                    const next = { ...waForm, accessToken: e.target.value };
                    setWaForm(next);
                    runLiveValidation(next, "accessToken");
                  }}
                  onBlur={() => runLiveValidation(waForm, "accessToken")}
                />
                {errFor("accessToken") ? (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("accessToken")}
                  </p>
                ) : (
                  <p className="stg-hint">For security, existing tokens are never displayed again.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="stg-footer">
        <p className="stg-hint">Save credentials after generating a System User token in Meta Business.</p>

        <button type="submit" className="stg-btn-primary" disabled={saving || loading}>
          <FaSave size={13} />
          {saving ? "Saving..." : "Save WhatsApp Settings"}
        </button>
      </div>
    </form>
  );
}
