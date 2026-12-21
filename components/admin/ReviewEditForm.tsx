"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FaArrowLeft,
  FaCamera,
  FaExclamationCircle,
  FaSave,
  FaStar,
  FaTrash,
} from "react-icons/fa";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import {
  validateReviewItem,
  type ValidationErrors,
} from "@/lib/settings-validation";

export default function ReviewEditForm({ id }: { id: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [image, setImage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState("");
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/testimonials/${id}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setNotFoundErr(json.message || "Review not found");
          return;
        }
        const d = json.data || {};
        setName(d.name || "");
        setRole(d.role || "");
        setImage(d.image || "");
        setRating(Math.min(5, Math.max(1, Number(d.rating) || 5)));
        setMessage(d.message || "");
        setStatus(
          d.status === "approved" || d.status === "rejected" ? d.status : "pending"
        );
      })
      .catch(() => setNotFoundErr("Failed to load review details."))
      .finally(() => setLoading(false));
  }, [id]);

  const runLive = (
    next: { name: string; role: string; rating: number; message: string },
    key?: string
  ) => {
    if (key) setTouched((prev) => ({ ...prev, [key]: true }));
    setErrors(validateReviewItem(next));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("alt", `${name || "Student"} review photo`);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        notifyError(data?.message || "Failed to upload image.");
        return;
      }
      setImage(data.url);
      notifySuccess("Image uploaded! Click Save Changes to apply.");
    } catch {
      notifyError("Network error while uploading image.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateReviewItem({ name, role, rating, message });
    setTouched({ name: true, role: true, rating: true, message: true });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/testimonials/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          role: role.trim(),
          image: image.trim(),
          rating,
          message: message.trim(),
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        notifyError(data.message || "Failed to update review");
        return;
      }
      notifySuccess(data.message || "Review updated successfully!");
      router.push("/admin/reviews");
      router.refresh();
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const initials = String(name || "S")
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
            <p className="d-empty">Loading review details...</p>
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
            <Link
              href="/admin/reviews"
              className="stg-btn-secondary"
              style={{ textDecoration: "none" }}
            >
              <FaArrowLeft size={12} /> Back to Reviews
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
          href="/admin/reviews"
          className="stg-btn-secondary"
          style={{ textDecoration: "none", padding: "7px 14px", fontSize: "0.82rem" }}
        >
          <FaArrowLeft size={11} /> Back to Reviews
        </Link>
      </div>

      <div className="stg-hero">
        <div className="stg-hero-left">
          <div style={{ position: "relative", flexShrink: 0 }}>
            <div
              className="stg-hero-icon"
              style={{
                borderRadius: "50%",
                fontWeight: 700,
                fontSize: "1.1rem",
                overflow: "hidden",
                padding: image ? 0 : undefined,
              }}
            >
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image}
                  alt={name || "Reviewer"}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                initials || "S"
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageUpload}
              style={{ display: "none" }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => (image ? setImage("") : fileRef.current?.click())}
              aria-label={image ? "Remove photo" : "Upload photo"}
              title={uploading ? "Uploading..." : image ? "Remove photo" : "Upload photo"}
              style={{
                position: "absolute",
                right: -2,
                bottom: -2,
                width: 24,
                height: 24,
                borderRadius: "50%",
                border: "2px solid #ffffff",
                background: image ? "#b91c1c" : "#c89b3c",
                color: image ? "#ffffff" : "#3a0608",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: uploading ? "default" : "pointer",
              }}
            >
              {image ? <FaTrash size={9} /> : <FaCamera size={10} />}
            </button>
          </div>
          <div>
            <h2 className="stg-hero-title">{name || "Edit Review"}</h2>
            <p className="stg-hero-sub">
              Update student review details, star rating, and approval status.
            </p>
          </div>
        </div>

        <span
          className={`stg-status ${
            status === "approved"
              ? "stg-status--on"
              : status === "rejected"
                ? "stg-status--off"
                : "stg-status--gold"
          }`}
        >
          <span className="stg-status-dot" />
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      </div>

      <div className="stg-card">
        <div className="stg-card-head">
          <h3>Review Details</h3>
          <span>Displayed in website testimonials when approved</span>
        </div>

        <div className="stg-card-body">
          <div className="stg-grid">
            <div className="stg-field">
              <label className="stg-label">Student Name *</label>
              <input
                className={`stg-input ${touched.name && errors.name ? "is-error" : ""}`}
                placeholder="e.g. Rahul Sharma"
                value={name}
                onChange={(e) => {
                  const v = e.target.value;
                  setName(v);
                  runLive({ name: v, role, rating, message }, "name");
                }}
                onBlur={() => runLive({ name, role, rating, message }, "name")}
              />
              {touched.name && errors.name && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errors.name}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Role / Exam</label>
              <input
                className={`stg-input ${touched.role && errors.role ? "is-error" : ""}`}
                placeholder="e.g. UPSC Aspirant"
                value={role}
                onChange={(e) => {
                  const v = e.target.value;
                  setRole(v);
                  runLive({ name, role: v, rating, message }, "role");
                }}
                onBlur={() => runLive({ name, role, rating, message }, "role")}
              />
              {touched.role && errors.role && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errors.role}
                </p>
              )}
            </div>

            <div className="stg-field">
              <label className="stg-label">Rating *</label>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 12px",
                  borderRadius: 10,
                  border: "1px solid #dfd1c2",
                  background: "#fffdf9",
                  width: "fit-content",
                }}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => {
                      setRating(star);
                      runLive({ name, role, rating: star, message }, "rating");
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 2,
                      cursor: "pointer",
                      display: "inline-flex",
                    }}
                  >
                    <FaStar
                      size={20}
                      color={star <= rating ? "#d4a853" : "#e3d6c8"}
                    />
                  </button>
                ))}
                <span className="rev-score" style={{ marginLeft: 6 }}>
                  {rating}.0 / 5
                </span>
              </div>
            </div>

            <div className="stg-field">
              <label className="stg-label">Approval Status</label>
              <select
                className="stg-select"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "pending" | "approved" | "rejected")
                }
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved (Visible on site)</option>
                <option value="rejected">Rejected (Hidden)</option>
              </select>
            </div>

            <div className="stg-field stg-span-2">
              <label className="stg-label">Review Message *</label>
              <textarea
                rows={4}
                className={`stg-input ${touched.message && errors.message ? "is-error" : ""}`}
                placeholder="Write the student's review..."
                value={message}
                style={{ resize: "vertical", lineHeight: 1.55 }}
                onChange={(e) => {
                  const v = e.target.value;
                  setMessage(v);
                  runLive({ name, role, rating, message: v }, "message");
                }}
                onBlur={() => runLive({ name, role, rating, message }, "message")}
              />
              {touched.message && errors.message && (
                <p className="stg-field-error">
                  <FaExclamationCircle size={11} />
                  {errors.message}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="stg-footer" style={{ justifyContent: "flex-end" }}>
        <div className="stg-btn-row">
          <Link
            href="/admin/reviews"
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
