"use client";

import { useEffect, useRef, useState } from "react";
import { FaCamera, FaSave, FaTrash } from "react-icons/fa";
import { useAuth } from "@/components/AuthProvider";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

export default function DashboardProfilePage() {
  const { user, setUser, refreshUser } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [avatar, setAvatar] = useState("");
  const [examTarget, setExamTarget] = useState("");
  const [idType, setIdType] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [address, setAddress] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setEmail(user.email || "");
    setPhone(user.phone || "");
    setAvatar(user.avatar || "");
    setExamTarget(user.examTarget || "");
    setIdType(user.idType || "");
    setIdNumber(user.idNumber || "");
    setAddress(user.address || "");
    setEmergencyContact(user.emergencyContact || "");
  }, [user]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("alt", `${name || "Customer"} profile photo`);

      const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
      const uploadJson = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok || !uploadJson?.url) {
        notifyError(uploadJson?.message || "Failed to upload photo.");
        return;
      }

      const saveRes = await fetch("/api/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: uploadJson.url }),
      });
      const saveJson = await saveRes.json().catch(() => ({}));
      if (!saveRes.ok) {
        notifyError(saveJson?.message || "Photo uploaded, but failed to save.");
        return;
      }

      const nextAvatar = saveJson?.data?.avatar || uploadJson.url;
      setAvatar(nextAvatar);
      if (user) setUser({ ...user, avatar: nextAvatar });
      notifySuccess("Profile photo updated!");
    } catch {
      notifyError("Network error while uploading photo.");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setUploading(true);
    try {
      const res = await fetch("/api/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: "" }),
      });
      if (res.ok) {
        setAvatar("");
        if (user) setUser({ ...user, avatar: "" });
        notifySuccess("Profile photo removed.");
      } else {
        notifyError("Failed to remove photo.");
      }
    } catch {
      notifyError("Network error.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          avatar,
          examTarget,
          idType,
          idNumber,
          address,
          emergencyContact,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await refreshUser();
        notifySuccess("Profile updated!");
      } else {
        notifyError(data.message || "Failed to update profile.");
      }
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const initials = (name || email || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");

  return (
    <>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(250px, 300px) minmax(0, 1fr)",
          gap: 18,
          alignItems: "start",
        }}
      >
        {/* Left: Profile Summary Card */}
        <aside
          style={{
            background: "#ffffff",
            border: "1px solid #eadfcd",
            borderRadius: 14,
            overflow: "hidden",
            boxShadow: "0 4px 16px rgba(90, 11, 13, 0.04)",
          }}
        >
          <div
            style={{
              height: 68,
              background: "linear-gradient(135deg, #5a0b0d 0%, #3a0608 100%)",
            }}
          />

          <div
            style={{
              padding: "0 20px 22px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
            }}
          >
            {/* Avatar with Camera Badge */}
            <div style={{ position: "relative", marginTop: -46, marginBottom: 12 }}>
              <div
                style={{
                  width: 92,
                  height: 92,
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "4px solid #ffffff",
                  background: "#5a0b0d",
                  color: "#fffaf2",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.75rem",
                  fontWeight: 800,
                  boxShadow: "0 6px 18px rgba(58, 6, 8, 0.18)",
                }}
              >
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatar}
                    alt={name || "Profile"}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  initials || "U"
                )}
              </div>

              <button
                type="button"
                disabled={uploading}
                onClick={() => (avatar ? handleRemoveAvatar() : fileRef.current?.click())}
                aria-label={avatar ? "Remove profile photo" : "Upload profile photo"}
                title={uploading ? "Please wait..." : avatar ? "Remove photo" : "Upload photo"}
                style={{
                  position: "absolute",
                  right: 2,
                  bottom: 2,
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  border: "2px solid #ffffff",
                  background: avatar ? "#b91c1c" : "#c89b3c",
                  color: avatar ? "#ffffff" : "#3a0608",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: uploading ? "default" : "pointer",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.18)",
                }}
              >
                {avatar ? <FaTrash size={11} /> : <FaCamera size={12} />}
              </button>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleAvatarUpload}
              style={{ display: "none" }}
            />

            <strong style={{ fontSize: "1.06rem", color: "#2b1d16" }}>
              {name || "Member"}
            </strong>
            <span
              style={{
                fontSize: "0.82rem",
                color: "#7c6252",
                marginTop: 2,
                wordBreak: "break-all",
              }}
            >
              {email}
            </span>

            {examTarget && (
              <span
                style={{
                  marginTop: 10,
                  padding: "3px 10px",
                  borderRadius: 999,
                  background: "#f5ebd9",
                  border: "1px solid #e2cca2",
                  color: "#5a0b0d",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                }}
              >
                {examTarget}
              </span>
            )}

            <span style={{ fontSize: "0.72rem", color: "#9a8a7c", marginTop: 12 }}>
              {uploading ? "Uploading photo..." : "JPG, PNG, WebP · Max 5 MB"}
            </span>
          </div>
        </aside>

        {/* Right: Edit Details Form */}
        <form
          onSubmit={handleSave}
          style={{
            background: "#ffffff",
            border: "1px solid #eadfcd",
            borderRadius: 14,
            padding: "22px 24px",
            boxShadow: "0 4px 16px rgba(90, 11, 13, 0.04)",
            display: "grid",
            gap: 20,
          }}
        >
          {/* Section 1: Personal */}
          <div>
            <h2
              style={{
                margin: "0 0 12px",
                fontSize: "0.78rem",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "#5a0b0d",
                paddingBottom: 6,
                borderBottom: "1px solid #efe4d7",
              }}
            >
              Personal Details
            </h2>
            <div className="d-form-grid" style={{ marginBottom: 0 }}>
              <div className="stg-field">
                <label className="stg-label">Full Name *</label>
                <input
                  className="stg-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="stg-field">
                <label className="stg-label">Email Address</label>
                <input
                  className="stg-input"
                  value={email}
                  disabled
                  style={{ background: "#faf7f2", color: "#7c6252" }}
                />
              </div>

              <div className="stg-field">
                <label className="stg-label">Phone (WhatsApp)</label>
                <input
                  className="stg-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile"
                />
              </div>

              <div className="stg-field">
                <label className="stg-label">Exam Target</label>
                <input
                  className="stg-input"
                  value={examTarget}
                  onChange={(e) => setExamTarget(e.target.value)}
                  placeholder="e.g. MPPSC, UPSC, SSC, NEET"
                />
              </div>
            </div>
          </div>

          {/* Section 2: KYC & Address */}
          <div>
            <h2
              style={{
                margin: "0 0 12px",
                fontSize: "0.78rem",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "#5a0b0d",
                paddingBottom: 6,
                borderBottom: "1px solid #efe4d7",
              }}
            >
              KYC &amp; Address
            </h2>
            <div className="d-form-grid" style={{ marginBottom: 0 }}>
              <div className="stg-field">
                <label className="stg-label">ID Proof Type</label>
                <select
                  className="stg-select"
                  value={idType}
                  onChange={(e) => setIdType(e.target.value)}
                >
                  <option value="">Select ID Type</option>
                  <option value="Aadhaar">Aadhaar</option>
                  <option value="College ID">College ID</option>
                  <option value="PAN">PAN</option>
                  <option value="Driving License">Driving License</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="stg-field">
                <label className="stg-label">ID Proof Number</label>
                <input
                  className="stg-input"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="e.g. XXXX-1234"
                />
              </div>

              <div className="stg-field">
                <label className="stg-label">Emergency Contact</label>
                <input
                  className="stg-input"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Parent or guardian mobile"
                />
              </div>

              <div className="stg-field">
                <label className="stg-label">Current Address</label>
                <input
                  className="stg-input"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Hostel / Area in Indore"
                />
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              paddingTop: 14,
              borderTop: "1px solid #efe4d7",
            }}
          >
            <button
              type="submit"
              className="btn"
              disabled={saving}
              style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
            >
              <FaSave size={12} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
