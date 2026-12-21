"use client";

import { useEffect, useState } from "react";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import {
  FaCheck,
  FaCreditCard,
  FaExclamationCircle,
  FaFlask,
  FaGlobe,
  FaKey,
  FaSave,
  FaShieldAlt,
} from "react-icons/fa";
import {
  validatePaymentSettings,
  type ValidationErrors,
} from "@/lib/settings-validation";

export default function PaymentSettingsManager() {
  const [form, setForm] = useState({
    isActive: false,
    mode: "test",
    testKeyId: "",
    testKeySecret: "",
    liveKeyId: "",
    liveKeySecret: "",
    webhookSecret: "",
    currency: "INR",
  });
  const [secretStatus, setSecretStatus] = useState({
    testKeySecretSet: false,
    liveKeySecretSet: false,
    webhookSecretSet: false,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/payment-settings")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data) {
          setForm((prev) => ({
            ...prev,
            isActive: Boolean(j.data.isActive),
            mode: j.data.mode || "test",
            testKeyId: j.data.testKeyId || "",
            liveKeyId: j.data.liveKeyId || "",
            currency: j.data.currency || "INR",
          }));
          setSecretStatus({
            testKeySecretSet: Boolean(j.data.testKeySecretSet),
            liveKeySecretSet: Boolean(j.data.liveKeySecretSet),
            webhookSecretSet: Boolean(j.data.webhookSecretSet),
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const runLiveValidation = (next: typeof form, markKey?: string) => {
    if (markKey) setTouched((prev) => ({ ...prev, [markKey]: true }));
    setErrors(
      validatePaymentSettings(next, {
        testKeySecretSet: secretStatus.testKeySecretSet,
        liveKeySecretSet: secretStatus.liveKeySecretSet,
      })
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validatePaymentSettings(form, {
      testKeySecretSet: secretStatus.testKeySecretSet,
      liveKeySecretSet: secretStatus.liveKeySecretSet,
    });
    setTouched({
      currency: true,
      testKeyId: true,
      testKeySecret: true,
      liveKeyId: true,
      liveKeySecret: true,
      webhookSecret: true,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/payment-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        setErrors({});
        notifySuccess(data.message || "Razorpay settings saved!");
        setForm((prev) => ({
          ...prev,
          testKeySecret: "",
          liveKeySecret: "",
          webhookSecret: "",
        }));
        if (form.testKeySecret) setSecretStatus((s) => ({ ...s, testKeySecretSet: true }));
        if (form.liveKeySecret) setSecretStatus((s) => ({ ...s, liveKeySecretSet: true }));
        if (form.webhookSecret) setSecretStatus((s) => ({ ...s, webhookSecretSet: true }));
      } else {
        if (data.errors) setErrors(data.errors);
        notifyError(data.message || "Failed to save Razorpay settings");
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
            <FaCreditCard />
          </div>
          <div>
            <h2 className="stg-hero-title">Razorpay Payment Gateway</h2>
            <p className="stg-hero-sub">
              Manage Test and Live API keys, currency, and webhook verification for online membership payments.
            </p>
          </div>
        </div>
        <span
          className={`stg-status ${
            form.isActive
              ? form.mode === "live"
                ? "stg-status--on"
                : "stg-status--gold"
              : "stg-status--off"
          }`}
        >
          <span className="stg-status-dot" />
          {form.isActive
            ? form.mode === "live"
              ? "Active • Live Mode"
              : "Active • Test Mode"
            : "Gateway Disabled"}
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaShieldAlt />
            Gateway Configuration
          </h3>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 600, color: form.isActive ? "#15803d" : "#7c6252" }}>
              {form.isActive ? "Enabled" : "Disabled"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={form.isActive}
              aria-label="Toggle Razorpay Gateway Status"
              className={`stg-switch ${form.isActive ? "on" : ""}`}
              onClick={() => {
                const next = { ...form, isActive: !form.isActive };
                setForm(next);
                runLiveValidation(next);
              }}
            >
              <span className="stg-switch-thumb" />
            </button>
          </div>
        </div>

        <div className="stg-card-body">
          {loading ? (
            <p className="d-empty">Loading payment settings...</p>
          ) : (
            <div className="stg-grid">
              <div className="stg-field">
                <label className="stg-label">Active Mode</label>
                <select
                  className="stg-select"
                  value={form.mode}
                  onChange={(e) => {
                    const next = { ...form, mode: e.target.value };
                    setForm(next);
                    runLiveValidation(next);
                  }}
                >
                  <option value="test">Test Mode (Sandbox)</option>
                  <option value="live">Live Mode (Real payments)</option>
                </select>
              </div>

              <div className="stg-field">
                <label className="stg-label">Currency *</label>
                <input
                  className={`stg-input ${errFor("currency") ? "is-error" : ""}`}
                  placeholder="INR"
                  value={form.currency}
                  onChange={(e) => {
                    const next = { ...form, currency: e.target.value.toUpperCase() };
                    setForm(next);
                    runLiveValidation(next, "currency");
                  }}
                  onBlur={() => runLiveValidation(form, "currency")}
                />
                {errFor("currency") && (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("currency")}
                  </p>
                )}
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
                <FaFlask />
                Test Credentials
              </h3>
              <span>Used when mode is set to Test</span>
            </div>
            <div className="stg-card-body">
              <div className="stg-grid">
                <div className="stg-field">
                  <label className="stg-label">
                    Test Key ID {form.isActive && form.mode === "test" ? "*" : ""}
                  </label>
                  <input
                    className={`stg-input ${errFor("testKeyId") ? "is-error" : ""}`}
                    placeholder="rzp_test_..."
                    value={form.testKeyId}
                    onChange={(e) => {
                      const next = { ...form, testKeyId: e.target.value };
                      setForm(next);
                      runLiveValidation(next, "testKeyId");
                    }}
                    onBlur={() => runLiveValidation(form, "testKeyId")}
                  />
                  {errFor("testKeyId") && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {errFor("testKeyId")}
                    </p>
                  )}
                </div>
                <div className="stg-field">
                  <label className="stg-label">
                    <span className="stg-label-main">
                      <FaKey size={12} />
                      Test Key Secret{" "}
                      {form.isActive && form.mode === "test" && !secretStatus.testKeySecretSet
                        ? "*"
                        : ""}
                    </span>
                    {secretStatus.testKeySecretSet && (
                      <span className="stg-saved-pill">
                        <FaCheck size={9} /> Saved
                      </span>
                    )}
                  </label>
                  <input
                    type="password"
                    className={`stg-input ${errFor("testKeySecret") ? "is-error" : ""}`}
                    placeholder="Leave blank to keep existing"
                    value={form.testKeySecret}
                    onChange={(e) => {
                      const next = { ...form, testKeySecret: e.target.value };
                      setForm(next);
                      runLiveValidation(next, "testKeySecret");
                    }}
                    onBlur={() => runLiveValidation(form, "testKeySecret")}
                  />
                  {errFor("testKeySecret") && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {errFor("testKeySecret")}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="stg-card">
            <div className="stg-card-head">
              <h3>
                <FaGlobe />
                Live Credentials & Webhook
              </h3>
              <span>Production keys for real transactions</span>
            </div>
            <div className="stg-card-body">
              <div className="stg-grid">
                <div className="stg-field">
                  <label className="stg-label">
                    Live Key ID {form.isActive && form.mode === "live" ? "*" : ""}
                  </label>
                  <input
                    className={`stg-input ${errFor("liveKeyId") ? "is-error" : ""}`}
                    placeholder="rzp_live_..."
                    value={form.liveKeyId}
                    onChange={(e) => {
                      const next = { ...form, liveKeyId: e.target.value };
                      setForm(next);
                      runLiveValidation(next, "liveKeyId");
                    }}
                    onBlur={() => runLiveValidation(form, "liveKeyId")}
                  />
                  {errFor("liveKeyId") && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {errFor("liveKeyId")}
                    </p>
                  )}
                </div>
                <div className="stg-field">
                  <label className="stg-label">
                    <span className="stg-label-main">
                      <FaKey size={12} />
                      Live Key Secret{" "}
                      {form.isActive && form.mode === "live" && !secretStatus.liveKeySecretSet
                        ? "*"
                        : ""}
                    </span>
                    {secretStatus.liveKeySecretSet && (
                      <span className="stg-saved-pill">
                        <FaCheck size={9} /> Saved
                      </span>
                    )}
                  </label>
                  <input
                    type="password"
                    className={`stg-input ${errFor("liveKeySecret") ? "is-error" : ""}`}
                    placeholder="Leave blank to keep existing"
                    value={form.liveKeySecret}
                    onChange={(e) => {
                      const next = { ...form, liveKeySecret: e.target.value };
                      setForm(next);
                      runLiveValidation(next, "liveKeySecret");
                    }}
                    onBlur={() => runLiveValidation(form, "liveKeySecret")}
                  />
                  {errFor("liveKeySecret") && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {errFor("liveKeySecret")}
                    </p>
                  )}
                </div>
                <div className="stg-field stg-span-2">
                  <label className="stg-label">
                    <span className="stg-label-main">Webhook Secret</span>
                    {secretStatus.webhookSecretSet && (
                      <span className="stg-saved-pill">
                        <FaCheck size={9} /> Saved
                      </span>
                    )}
                  </label>
                  <input
                    type="password"
                    className={`stg-input ${errFor("webhookSecret") ? "is-error" : ""}`}
                    placeholder="Optional (for verifying webhook signatures)"
                    value={form.webhookSecret}
                    onChange={(e) => {
                      const next = { ...form, webhookSecret: e.target.value };
                      setForm(next);
                      runLiveValidation(next, "webhookSecret");
                    }}
                    onBlur={() => runLiveValidation(form, "webhookSecret")}
                  />
                  {errFor("webhookSecret") && (
                    <p className="stg-field-error">
                      <FaExclamationCircle size={11} />
                      {errFor("webhookSecret")}
                    </p>
                  )}
                </div>
              </div>

              <div className="stg-code-box" style={{ marginTop: 18 }}>
                <strong>Webhook URL:</strong>
                <code>/api/payment/webhook</code>
                <span style={{ marginLeft: 6 }}>Events:</span>
                <code>payment.captured</code>
                <code>order.paid</code>
                <code>payment.failed</code>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="stg-footer">
        <p className="stg-hint">Secret keys are write-only and stored safely in the database.</p>

        <button type="submit" className="stg-btn-primary" disabled={saving || loading}>
          <FaSave size={13} />
          {saving ? "Saving..." : "Save Razorpay Settings"}
        </button>
      </div>
    </form>
  );
}
