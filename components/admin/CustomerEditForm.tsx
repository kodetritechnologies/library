"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FaArrowLeft,
  FaExclamationCircle,
  FaIdCard,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaSave,
  FaUser,
} from "react-icons/fa";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import { isValidEmail } from "@/lib/settings-validation";

const ID_TYPES = ["Aadhaar", "College ID", "PAN", "Driving License", "Other"];

interface FormState {
  name: string;
  email: string;
  phone: string;
  examTarget: string;
  emergencyContact: string;
  address: string;
  idType: string;
  idNumber: string;
  isActive: boolean;
}

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  phone: "",
  examTarget: "",
  emergencyContact: "",
  address: "",
  idType: "",
  idNumber: "",
  isActive: true,
};

function validateCustomer(form: FormState): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = form.name.trim();
  if (!name) errors.name = "Full name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";

  const email = form.email.trim();
  if (email && !isValidEmail(email)) {
    errors.email = "Enter a valid email address.";
  }

  const phone = form.phone.trim();
  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      errors.phone = "Enter a valid phone number (10–15 digits).";
    }
  }

  const emergency = form.emergencyContact.trim();
  if (emergency) {
    const digits = emergency.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      errors.emergencyContact = "Enter a valid contact number (10–15 digits).";
    }
  }

  return errors;
}

export default function CustomerEditForm({ id }: { id: string }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/customers/${id}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setNotFoundErr(json.message || "Member not found");
          return;
        }
        const d = json.data || {};
        setForm({
          name: d.name || "",
          email: d.email && !String(d.email).endsWith("@otp.apnaabhyasindore.com") ? d.email : "",
          phone: d.phone || "",
          examTarget: d.examTarget || "",
          emergencyContact: d.emergencyContact || "",
          address: d.address || "",
          idType: d.idType || "",
          idNumber: d.idNumber || "",
          isActive: d.isActive !== false,
        });
      })
      .catch(() => setNotFoundErr("Failed to load member details."))
      .finally(() => setLoading(false));
  }, [id]);

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    const next = { ...form, [key]: value };
    setForm(next);
    setTouched((prev) => ({ ...prev, [key]: true }));
    setErrors(validateCustomer(next));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateCustomer(form);
    setTouched({
      name: true,
      email: true,
      phone: true,
      emergencyContact: true,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        examTarget: form.examTarget.trim(),
        emergencyContact: form.emergencyContact.trim(),
        address: form.address.trim(),
        idType: form.idType,
        idNumber: form.idNumber.trim(),
        isActive: form.isActive,
      };
      if (form.email.trim()) payload.email = form.email.trim().toLowerCase();

      const res = await fetch(`/api/customers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.message || "Failed to update member");
        return;
      }
      notifySuccess(data.message || "Member details updated!");
      router.push("/admin/customers");
      router.refresh();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const errFor = (key: string) => (touched[key] ? errors[key] : "");
  const initials = String(form.name || "M")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");

  if (loading) {
    return (
      <div className="stg-page">
        <div className="stg-card">
          <div className="stg-card-body">
            <p className="d-empty">Loading member details...</p>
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
            <Link href="/admin/customers" className="stg-btn-secondary" style={{ textDecoration: "none" }}>
              <FaArrowLeft size={12} /> Back to Customers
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
          href="/admin/customers"
          className="stg-btn-secondary"
          style={{ textDecoration: "none", padding: "7px 14px", fontSize: "0.82rem" }}
        >
          <FaArrowLeft size={11} /> Back to Customers
        </Link>
      </div>

      <div className="stg-hero">
        <div className="stg-hero-left">
          <div
            className="stg-hero-icon"
            style={{ borderRadius: "50%", fontWeight: 700, fontSize: "1.1rem" }}
          >
            {initials || "M"}
          </div>
          <div>
            <h2 className="stg-hero-title">{form.name || "Edit Member"}</h2>
            <p className="stg-hero-sub">
              Update member contact details, exam target, KYC verification, and account status.
            </p>
          </div>
        </div>

        <span className={`stg-status ${form.isActive ? "stg-status--on" : "stg-status--off"}`}>
          <span className="stg-status-dot" />
          {form.isActive ? "Active Member" : "Inactive"}
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaUser />
            Basic Profile & Contact
          </h3>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 600, color: form.isActive ? "#15803d" : "#991b1b" }}>
              {form.isActive ? "Active" : "Inactive"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={form.isActive}
              aria-label="Toggle Member Active Status"
              className={`stg-switch ${form.isActive ? "on" : ""}`}
              onClick={() => updateField("isActive", !form.isActive)}
            >
              <span className="stg-switch-thumb" />
            </button>
          </div>
        </div>

        <div className="stg-card-body">
          <div className="stg-grid">
            <div className="stg-field">
              <label className="stg-label">Full Name *</label>
              <input
                className={`stg-input ${errFor("name") ? "is-error" : ""}`}
                placeholder="Member full name"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
              />
              {errFor("name") && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errFor("name")}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Exam Target</label>
              <input
                className="stg-input"
                placeholder="e.g. MPPSC, UPSC, NEET, JEE"
                value={form.examTarget}
                onChange={(e) => updateField("examTarget", e.target.value)}
              />
            </div>

            <div className="stg-field">
              <label className="stg-label">
                <span className="stg-label-main">
                  <FaPhoneAlt size={12} /> Phone Number
                </span>
              </label>
              <input
                className={`stg-input ${errFor("phone") ? "is-error" : ""}`}
                placeholder="10-digit mobile number"
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
              />
              {errFor("phone") && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errFor("phone")}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Email Address</label>
              <input
                type="email"
                className={`stg-input ${errFor("email") ? "is-error" : ""}`}
                placeholder="member@example.com"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
              />
              {errFor("email") && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errFor("email")}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Emergency Contact (ICE)</label>
              <input
                className={`stg-input ${errFor("emergencyContact") ? "is-error" : ""}`}
                placeholder="Parent / guardian number"
                value={form.emergencyContact}
                onChange={(e) => updateField("emergencyContact", e.target.value)}
              />
              {errFor("emergencyContact") && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errFor("emergencyContact")}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">
                <span className="stg-label-main">
                  <FaMapMarkerAlt size={12} /> Address
                </span>
              </label>
              <input
                className="stg-input"
                placeholder="City / locality / hostel address"
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>
            <FaIdCard />
            KYC Verification Details
          </h3>
          <span>{form.idType ? "Submitted" : "Pending"}</span>
        </div>

        <div className="stg-card-body">
          <div className="stg-grid">
            <div className="stg-field">
              <label className="stg-label">ID Type</label>
              <select
                className="stg-select"
                value={form.idType}
                onChange={(e) => updateField("idType", e.target.value)}
              >
                <option value="">— Not submitted —</option>
                {ID_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="stg-field">
              <label className="stg-label">ID Number</label>
              <input
                className="stg-input"
                placeholder="Enter ID number"
                value={form.idNumber}
                onChange={(e) => updateField("idNumber", e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="stg-footer" style={{ justifyContent: "flex-end" }}>
        <div className="stg-btn-row">
          <Link href="/admin/customers" className="stg-btn-secondary" style={{ textDecoration: "none" }}>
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
