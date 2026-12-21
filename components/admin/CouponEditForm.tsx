"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaArrowLeft, FaExclamationCircle, FaMagic, FaSave, FaTicketAlt } from "react-icons/fa";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

export default function CouponEditForm({ id }: { id: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "flat">("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [minAmount, setMinAmount] = useState("0");
  const [maxUses, setMaxUses] = useState("0");
  const [validTill, setValidTill] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/coupons/${id}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setNotFoundErr(json.message || "Coupon not found");
          return;
        }
        const d = json.data || {};
        setCode(d.code || "");
        setDiscountType(d.discountType === "flat" ? "flat" : "percent");
        setDiscountValue(String(d.discountValue ?? ""));
        setMinAmount(String(d.minAmount ?? 0));
        setMaxUses(String(d.maxUses ?? 0));
        setValidTill(d.validTill || "");
        setIsActive(d.isActive !== false);
      })
      .catch(() => setNotFoundErr("Failed to load coupon."))
      .finally(() => setLoading(false));
  }, [id]);

  const validate = (next = { code, discountType, discountValue }) => {
    const errs: Record<string, string> = {};
    if (next.code.trim().length < 2) errs.code = "Coupon code is required (min 2 chars).";
    const val = Number(next.discountValue);
    if (next.discountValue === "" || Number.isNaN(val) || val <= 0) {
      errs.discountValue = "Enter a valid discount greater than 0.";
    } else if (next.discountType === "percent" && val > 100) {
      errs.discountValue = "Percent discount cannot exceed 100%.";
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
      const res = await fetch(`/api/coupons/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountType,
          discountValue: Number(discountValue),
          minAmount: Number(minAmount) || 0,
          maxUses: Number(maxUses) || 0,
          validTill: validTill.trim(),
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.message || "Failed to update coupon");
        return;
      }
      notifySuccess("Coupon updated successfully!");
      router.push("/admin/coupons");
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
        <div className="stg-card"><div className="stg-card-body"><p className="d-empty">Loading coupon...</p></div></div>
      </div>
    );
  }

  if (notFoundErr) {
    return (
      <div className="stg-page">
        <div className="stg-card">
          <div className="stg-card-body" style={{ textAlign: "center", padding: 36 }}>
            <p style={{ color: "#991b1b", fontWeight: 600, marginBottom: 14 }}>{notFoundErr}</p>
            <Link href="/admin/coupons" className="stg-btn-secondary" style={{ textDecoration: "none" }}>
              <FaArrowLeft size={12} /> Back to Coupons
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form className="stg-page" onSubmit={handleSave} noValidate>
      <div>
        <Link href="/admin/coupons" className="stg-btn-secondary" style={{ textDecoration: "none", padding: "7px 14px", fontSize: "0.82rem" }}>
          <FaArrowLeft size={11} /> Back to Coupons
        </Link>
      </div>

      <div className="stg-hero">
        <div className="stg-hero-left">
          <div className="stg-hero-icon"><FaTicketAlt /></div>
          <div>
            <h2 className="stg-hero-title">{code || "Edit Coupon"}</h2>
            <p className="stg-hero-sub">Update discount rules, usage limits, and expiry date.</p>
          </div>
        </div>
        <span className={`stg-status ${isActive ? "stg-status--on" : "stg-status--off"}`}>
          <span className="stg-status-dot" />
          {isActive ? "Active" : "Inactive"}
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>Coupon Configuration</h3>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 600, color: isActive ? "#15803d" : "#991b1b" }}>
              {isActive ? "Active" : "Inactive"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              aria-label="Toggle Coupon Status"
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
              <label className="stg-label">Coupon Code *</label>
              <div className="stg-input-wrap">
                <input
                  className={`stg-input ${errors.code ? "is-error" : ""}`}
                  value={code}
                  onChange={(e) => {
                    const v = e.target.value.toUpperCase();
                    setCode(v);
                    setErrors(validate({ code: v, discountType, discountValue }));
                  }}
                />
                <button
                  type="button"
                  className="stg-btn-secondary"
                  style={{ flexShrink: 0, padding: "0 12px", fontSize: "0.78rem" }}
                  title="Generate random coupon code"
                  onClick={() => {
                    const prefixes = ["ABHYAS", "STUDY", "FOCUS", "SAVE", "INDORE"];
                    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
                    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
                    let suffix = "";
                    for (let i = 0; i < 4; i++) {
                      suffix += chars[Math.floor(Math.random() * chars.length)];
                    }
                    const generated = `${prefix}-${suffix}`;
                    setCode(generated);
                    setErrors(validate({ code: generated, discountType, discountValue }));
                  }}
                >
                  <FaMagic size={11} />
                  Generate
                </button>
              </div>
              {errors.code && <p className="stg-field-error"><FaExclamationCircle size={11} /> {errors.code}</p>}
            </div>

            <div className="stg-field">
              <label className="stg-label">Discount Type</label>
              <select
                className="stg-select"
                value={discountType}
                onChange={(e) => {
                  const v = e.target.value as "percent" | "flat";
                  setDiscountType(v);
                  setErrors(validate({ code, discountType: v, discountValue }));
                }}
              >
                <option value="percent">Percentage (%)</option>
                <option value="flat">Flat Amount (₹)</option>
              </select>
            </div>

            <div className="stg-field">
              <label className="stg-label">Discount Value *</label>
              <input
                type="number"
                min={1}
                className={`stg-input ${errors.discountValue ? "is-error" : ""}`}
                value={discountValue}
                onChange={(e) => {
                  const v = e.target.value;
                  setDiscountValue(v);
                  setErrors(validate({ code, discountType, discountValue: v }));
                }}
              />
              {errors.discountValue && <p className="stg-field-error"><FaExclamationCircle size={11} /> {errors.discountValue}</p>}
            </div>

            <div className="stg-field">
              <label className="stg-label">Minimum Order (₹)</label>
              <input type="number" min={0} className="stg-input" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} />
            </div>

            <div className="stg-field">
              <label className="stg-label">Max Uses (0 = Unlimited)</label>
              <input type="number" min={0} className="stg-input" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
            </div>

            <div className="stg-field">
              <label className="stg-label">Valid Till (optional)</label>
              <input type="date" className="stg-input" value={validTill} onChange={(e) => setValidTill(e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      <div className="stg-footer" style={{ justifyContent: "flex-end" }}>
        <div className="stg-btn-row">
          <Link href="/admin/coupons" className="stg-btn-secondary" style={{ textDecoration: "none" }}>Cancel</Link>
          <button type="submit" className="stg-btn-primary" disabled={saving}>
            <FaSave size={13} /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
