"use client";

import { useEffect, useState } from "react";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import {
  FaCheck,
  FaEnvelope,
  FaExclamationCircle,
  FaKey,
  FaPaperPlane,
  FaSave,
  FaServer,
  FaUserTag,
} from "react-icons/fa";
import {
  isValidEmail,
  validateSmtpSettings,
  type ValidationErrors,
} from "@/lib/settings-validation";

export default function SmtpSettingsManager() {
  const [smtpForm, setSmtpForm] = useState({
    isActive: false,
    host: "",
    port: "587",
    secure: false,
    user: "",
    pass: "",
    fromName: "Apna Abhyas Indore",
    fromEmail: "",
  });
  const [defaultTestEmail, setDefaultTestEmail] = useState("");
  const [smtpPassSet, setSmtpPassSet] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [testEmailError, setTestEmailError] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/smtp-settings").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
    ])
      .then(([smtpJson, siteJson]) => {
        if (siteJson?.data?.email) {
          setDefaultTestEmail(siteJson.data.email);
        }
        if (smtpJson?.data) {
          setSmtpForm({
            isActive: Boolean(smtpJson.data.isActive),
            host: smtpJson.data.host || "",
            port: String(smtpJson.data.port || "587"),
            secure: Boolean(smtpJson.data.secure),
            user: smtpJson.data.user || "",
            pass: "",
            fromName: smtpJson.data.fromName || "Apna Abhyas Indore",
            fromEmail: smtpJson.data.fromEmail || "",
          });
          setSmtpPassSet(Boolean(smtpJson.data.passSet));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const runLiveValidation = (next: typeof smtpForm, markKey?: string) => {
    if (markKey) setTouched((prev) => ({ ...prev, [markKey]: true }));
    setErrors(validateSmtpSettings(next, { passAlreadySet: smtpPassSet }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateSmtpSettings(smtpForm, {
      passAlreadySet: smtpPassSet,
    });
    setTouched({
      host: true,
      port: true,
      user: true,
      pass: true,
      fromName: true,
      fromEmail: true,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/smtp-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(smtpForm),
      });
      const data = await res.json();
      if (res.ok) {
        setErrors({});
        notifySuccess(data.message || "SMTP settings saved!");
        if (smtpForm.pass) setSmtpPassSet(true);
        setSmtpForm((prev) => ({ ...prev, pass: "" }));
      } else {
        if (data.errors) setErrors(data.errors);
        notifyError(data.message || "Failed to save SMTP settings");
      }
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    const target = (testEmail || defaultTestEmail).trim();
    if (!target || !isValidEmail(target)) {
      setTestEmailError("Enter a valid recipient email address.");
      notifyError("Please enter a valid test recipient email.");
      return;
    }
    setTestEmailError("");
    setTesting(true);
    try {
      const res = await fetch("/api/admin/smtp-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: target }),
      });
      const data = await res.json();
      if (!res.ok) notifyError(data.message || "Test failed");
      else notifySuccess(data.message || "Test email sent!");
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setTesting(false);
    }
  };

  const errFor = (key: string) => (touched[key] ? errors[key] : "");

  return (
    <form className="stg-page" onSubmit={handleSave} noValidate>
      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            <FaEnvelope />
          </div>
          <div>
            <h2 className="stg-hero-title">SMTP Email Settings</h2>
            <p className="stg-hero-sub">
              Configure your mail server to send OTP codes, booking confirmations, and receipts.
            </p>
          </div>
        </div>
        <span className={`stg-status ${smtpForm.isActive ? "stg-status--on" : "stg-status--off"}`}>
          <span className="stg-status-dot" />
          {smtpForm.isActive ? "SMTP Enabled" : "Disabled"}
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaServer />
            Mail Server & Encryption
          </h3>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 600, color: smtpForm.isActive ? "#15803d" : "#7c6252" }}>
              {smtpForm.isActive ? "Enabled" : "Disabled"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={smtpForm.isActive}
              aria-label="Toggle SMTP Email Status"
              className={`stg-switch ${smtpForm.isActive ? "on" : ""}`}
              onClick={() => {
                const next = { ...smtpForm, isActive: !smtpForm.isActive };
                setSmtpForm(next);
                runLiveValidation(next);
              }}
            >
              <span className="stg-switch-thumb" />
            </button>
          </div>
        </div>

        <div className="stg-card-body">
          {loading ? (
            <p className="d-empty">Loading SMTP settings...</p>
          ) : (
            <div className="stg-grid">
              <div className="stg-field">
                <label className="stg-label">SMTP Host {smtpForm.isActive ? "*" : ""}</label>
                <input
                  className={`stg-input ${errFor("host") ? "is-error" : ""}`}
                  placeholder="e.g. smtp.gmail.com"
                  value={smtpForm.host}
                  onChange={(e) => {
                    const next = { ...smtpForm, host: e.target.value };
                    setSmtpForm(next);
                    runLiveValidation(next, "host");
                  }}
                  onBlur={() => runLiveValidation(smtpForm, "host")}
                />
                {errFor("host") && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("host")}
                  </p>
                )}
              </div>

              <div className="stg-field">
                <label className="stg-label">SMTP Port {smtpForm.isActive ? "*" : ""}</label>
                <input
                  className={`stg-input ${errFor("port") ? "is-error" : ""}`}
                  placeholder="587 (TLS) or 465 (SSL)"
                  value={smtpForm.port}
                  onChange={(e) => {
                    const next = { ...smtpForm, port: e.target.value };
                    setSmtpForm(next);
                    runLiveValidation(next, "port");
                  }}
                  onBlur={() => runLiveValidation(smtpForm, "port")}
                />
                {errFor("port") && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("port")}
                  </p>
                )}
              </div>

              <div className="stg-field stg-span-2">
                <label className="stg-label">Encryption / Secure (SSL)</label>
                <select
                  className="stg-select"
                  value={smtpForm.secure ? "true" : "false"}
                  onChange={(e) =>
                    setSmtpForm({ ...smtpForm, secure: e.target.value === "true" })
                  }
                >
                  <option value="false">STARTTLS / Port 587 (Recommended)</option>
                  <option value="true">SSL/TLS / Port 465</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {!loading && (
        <>
          <div className="stg-card">
            <div className="stg-card-head">
              <h3>
                <FaKey />
                Authentication & Sender Details
              </h3>
              <span>Stored securely in MongoDB</span>
            </div>

            <div className="stg-card-body">
              <div className="stg-grid">
                <div className="stg-field">
                  <label className="stg-label">
                    SMTP Username / Email {smtpForm.isActive ? "*" : ""}
                  </label>
                  <input
                    className={`stg-input ${errFor("user") ? "is-error" : ""}`}
                    placeholder="e.g. yourname@gmail.com"
                    value={smtpForm.user}
                    onChange={(e) => {
                      const next = { ...smtpForm, user: e.target.value };
                      setSmtpForm(next);
                      runLiveValidation(next, "user");
                    }}
                    onBlur={() => runLiveValidation(smtpForm, "user")}
                  />
                  {errFor("user") && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {errFor("user")}
                    </p>
                  )}
                </div>

                <div className="stg-field">
                  <label className="stg-label">
                    <span className="stg-label-main">
                      SMTP Password / App Password{" "}
                      {smtpForm.isActive && !smtpPassSet ? "*" : ""}
                    </span>
                    {smtpPassSet && (
                      <span className="stg-saved-pill">
                        <FaCheck size={9} /> Saved
                      </span>
                    )}
                  </label>
                  <input
                    type="password"
                    className={`stg-input ${errFor("pass") ? "is-error" : ""}`}
                    placeholder="Leave blank to keep existing password"
                    value={smtpForm.pass}
                    onChange={(e) => {
                      const next = { ...smtpForm, pass: e.target.value };
                      setSmtpForm(next);
                      runLiveValidation(next, "pass");
                    }}
                    onBlur={() => runLiveValidation(smtpForm, "pass")}
                  />
                  {errFor("pass") && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {errFor("pass")}
                    </p>
                  )}
                </div>

                <div className="stg-field">
                  <label className="stg-label">
                    <span className="stg-label-main">
                      <FaUserTag size={12} />
                      From Name
                    </span>
                  </label>
                  <input
                    className={`stg-input ${errFor("fromName") ? "is-error" : ""}`}
                    placeholder="Apna Abhyas Indore"
                    value={smtpForm.fromName}
                    onChange={(e) => {
                      const next = { ...smtpForm, fromName: e.target.value };
                      setSmtpForm(next);
                      runLiveValidation(next, "fromName");
                    }}
                    onBlur={() => runLiveValidation(smtpForm, "fromName")}
                  />
                  {errFor("fromName") && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {errFor("fromName")}
                    </p>
                  )}
                </div>

                <div className="stg-field">
                  <label className="stg-label">From Email</label>
                  <input
                    className={`stg-input ${errFor("fromEmail") ? "is-error" : ""}`}
                    placeholder="no-reply@apnaabhyasindore.com"
                    value={smtpForm.fromEmail}
                    onChange={(e) => {
                      const next = { ...smtpForm, fromEmail: e.target.value };
                      setSmtpForm(next);
                      runLiveValidation(next, "fromEmail");
                    }}
                    onBlur={() => runLiveValidation(smtpForm, "fromEmail")}
                  />
                  {errFor("fromEmail") && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {errFor("fromEmail")}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="stg-card">
            <div className="stg-card-head">
              <h3>
                <FaPaperPlane />
                Verify Delivery
              </h3>
              <span>Send a quick test email after saving</span>
            </div>

            <div className="stg-card-body">
              <div className="stg-input-wrap">
                <input
                  type="email"
                  className={`stg-input ${testEmailError ? "is-error" : ""}`}
                  placeholder={defaultTestEmail || "admin@example.com"}
                  value={testEmail}
                  onChange={(e) => {
                    const v = e.target.value;
                    setTestEmail(v);
                    if (v.trim() && !isValidEmail(v)) {
                      setTestEmailError("Enter a valid recipient email address.");
                    } else {
                      setTestEmailError("");
                    }
                  }}
                />
                <button
                  type="button"
                  className="stg-btn-secondary"
                  onClick={handleTest}
                  disabled={testing}
                >
                  <FaPaperPlane size={12} />
                  {testing ? "Sending..." : "Send Test"}
                </button>
              </div>
              {testEmailError ? (
                <p className="stg-field-error" style={{ marginTop: 8 }}>
                  <FaExclamationCircle size={11} />
                  {testEmailError}
                </p>
              ) : (
                <p className="stg-hint" style={{ marginTop: 8 }}>
                  Leave blank to send to your default contact email ({defaultTestEmail || "not set"}).
                </p>
              )}
            </div>
          </div>
        </>
      )}

      <div className="stg-footer">
        <p className="stg-hint">For Gmail, use a 16-character App Password instead of your login password.</p>

        <button type="submit" className="stg-btn-primary" disabled={saving || loading}>
          <FaSave size={13} />
          {saving ? "Saving..." : "Save SMTP Settings"}
        </button>
      </div>
    </form>
  );
}
