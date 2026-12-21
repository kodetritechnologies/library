"use client";

import { useEffect, useState } from "react";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import {
  FaExclamationCircle,
  FaExternalLinkAlt,
  FaInstagram,
  FaSave,
  FaShareAlt,
  FaTelegramPlane,
  FaWhatsapp,
  FaYoutube,
} from "react-icons/fa";
import {
  validateSocialLinks,
  type ValidationErrors,
} from "@/lib/settings-validation";

const SOCIAL_FIELDS = [
  {
    key: "instagram",
    label: "Instagram URL",
    placeholder: "https://instagram.com/yourpage",
    icon: FaInstagram,
    color: "#E1306C",
    bg: "radial-gradient(circle at 30% 107%, #fdf497 0%, #fd5949 45%, #d6249f 60%, #285aeb 90%)",
  },
  {
    key: "youtube",
    label: "YouTube URL",
    placeholder: "https://youtube.com/@yourchannel",
    icon: FaYoutube,
    color: "#FF0000",
    bg: "#FF0000",
  },
  {
    key: "telegram",
    label: "Telegram URL",
    placeholder: "https://t.me/yourchannel",
    icon: FaTelegramPlane,
    color: "#26A5E4",
    bg: "#26A5E4",
  },
];

export default function SocialLinksManager() {
  const [form, setForm] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((json) => {
        const d = json?.data || {};
        setForm({
          instagram: d.instagram || "",
          youtube: d.youtube || "",
          telegram: d.telegram || "",
          whatsapp: d.whatsapp || "",
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const updateField = (key: string, value: string) => {
    const next = { ...form, [key]: value };
    setForm(next);
    setTouched((prev) => ({ ...prev, [key]: true }));
    const fieldErr = validateSocialLinks(next)[key];
    setErrors((prev) => {
      const copy = { ...prev };
      if (fieldErr) copy[key] = fieldErr;
      else delete copy[key];
      return copy;
    });
  };

  const handleBlur = (key: string) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    const all = validateSocialLinks(form);
    setErrors((prev) => {
      const copy = { ...prev };
      if (all[key]) copy[key] = all[key];
      else delete copy[key];
      return copy;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      instagram: (form.instagram || "").trim(),
      youtube: (form.youtube || "").trim(),
      telegram: (form.telegram || "").trim(),
      whatsapp: (form.whatsapp || "").trim(),
    };
    const validationErrors = validateSocialLinks(payload);
    setTouched({ instagram: true, youtube: true, telegram: true, whatsapp: true });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setErrors({});
        notifySuccess("Social links saved successfully!");
      } else {
        if (data.errors) setErrors(data.errors);
        notifyError(data.message || "Failed to save social links");
      }
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const errFor = (key: string) => (touched[key] ? errors[key] : "");
  const waDigits = (form.whatsapp || "").replace(/\D/g, "");
  const configuredCount =
    SOCIAL_FIELDS.filter((f) => Boolean((form[f.key] || "").trim()) && !errors[f.key]).length +
    (waDigits && !errors.whatsapp ? 1 : 0);

  return (
    <form className="stg-page" onSubmit={handleSave} noValidate>
      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon">
            <FaShareAlt />
          </div>
          <div>
            <h2 className="stg-hero-title">Social Media Links</h2>
            <p className="stg-hero-sub">
              Manage official links shown in the website footer and WhatsApp enquiry buttons.
            </p>
          </div>
        </div>
        <span className="stg-status stg-status--on">
          <span className="stg-status-dot" />
          {configuredCount} / 4 Connected
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaShareAlt />
            Social Profiles & WhatsApp
          </h3>
          <span>Synced with footer & header buttons</span>
        </div>

        <div className="stg-card-body">
          {loading ? (
            <p className="d-empty">Loading social links...</p>
          ) : (
            <div className="stg-grid">
              {SOCIAL_FIELDS.map((f) => {
                const Icon = f.icon;
                const val = (form[f.key] || "").trim();
                const fieldErr = errFor(f.key);
                return (
                  <div className="stg-field" key={f.key}>
                    <label className="stg-label">
                      <span className="stg-label-main">
                        <Icon style={{ color: f.color }} />
                        {f.label}
                      </span>
                    </label>
                    <div className="stg-input-wrap">
                      <input
                        type="url"
                        className={`stg-input ${fieldErr ? "is-error" : ""}`}
                        placeholder={f.placeholder}
                        value={form[f.key] || ""}
                        onChange={(e) => updateField(f.key, e.target.value)}
                        onBlur={() => handleBlur(f.key)}
                      />
                      {val && !fieldErr && (
                        <a
                          href={val}
                          target="_blank"
                          rel="noreferrer"
                          className="stg-icon-link"
                          title={`Open ${f.label}`}
                        >
                          <FaExternalLinkAlt size={12} />
                        </a>
                      )}
                    </div>
                    {fieldErr && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {fieldErr}
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="stg-field">
                <label className="stg-label">
                  <span className="stg-label-main">
                    <FaWhatsapp style={{ color: "#25D366" }} />
                    WhatsApp Number
                  </span>
                </label>
                <div className="stg-input-wrap">
                  <input
                    className={`stg-input ${errFor("whatsapp") ? "is-error" : ""}`}
                    placeholder="917311234567"
                    value={form.whatsapp || ""}
                    onChange={(e) => updateField("whatsapp", e.target.value)}
                    onBlur={() => handleBlur("whatsapp")}
                  />
                  {waDigits && !errFor("whatsapp") && (
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noreferrer"
                      className="stg-icon-link"
                      title="Open WhatsApp chat"
                    >
                      <FaExternalLinkAlt size={12} />
                    </a>
                  )}
                </div>
                {errFor("whatsapp") ? (
                  <p className="stg-field-error">
                    <FaExclamationCircle size={11} />
                    {errFor("whatsapp")}
                  </p>
                ) : (
                  <p className="stg-hint">Digits only with country code (e.g., 917311234567).</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>Live Footer Preview</h3>
          <span>How icons appear on your website footer</span>
        </div>
        <div className="stg-card-body">
          <div className="stg-preview-bar">
            <div>
              <strong style={{ display: "block", fontSize: "0.9rem", letterSpacing: "0.04em" }}>
                FOLLOW US
              </strong>
              <span style={{ fontSize: "0.78rem", color: "rgba(255,240,223,0.75)" }}>
                Click any link icon above to test the destination URL
              </span>
            </div>
            <div className="stg-preview-icons">
              {SOCIAL_FIELDS.map((f) => {
                const Icon = f.icon;
                return (
                  <span
                    key={f.key}
                    className="stg-preview-icon"
                    style={{
                      background: f.bg,
                      opacity: (form[f.key] || "").trim() && !errors[f.key] ? 1 : 0.35,
                    }}
                  >
                    <Icon />
                  </span>
                );
              })}
              <span
                className="stg-preview-icon"
                style={{
                  background: "#25D366",
                  opacity: waDigits && !errors.whatsapp ? 1 : 0.35,
                }}
              >
                <FaWhatsapp />
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="stg-footer">
        <p className="stg-hint">All social icons update live in the website footer after saving.</p>

        <button type="submit" className="stg-btn-primary" disabled={saving || loading}>
          <FaSave size={13} />
          {saving ? "Saving..." : "Save Social Links"}
        </button>
      </div>
    </form>
  );
}
