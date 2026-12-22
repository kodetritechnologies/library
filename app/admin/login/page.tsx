"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FaArrowRight, FaRedoAlt } from "react-icons/fa";
import OtpInput from "@/components/OtpInput";

export default function AdminLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpLength, setOtpLength] = useState(6);
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");
    setInfo("");
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setError("Please enter a valid admin or staff email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleaned, type: "admin" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Could not send OTP");
        return;
      }
      setInfo(data.message || "OTP sent successfully!");
      setOtpLength(data.otpLength === 6 ? 6 : 4);
      setOtp("");
      setStep("otp");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleanOtp = otp.replace(/\D/g, "");
    if (cleanOtp.length !== otpLength) {
      setError(`Please enter all ${otpLength} digits.`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: cleanOtp,
          type: "admin",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Invalid or expired OTP");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #5a0b0d 0%, #2d0506 100%)",
        padding: 20,
      }}
    >
      <div
        className="d-card"
        style={{ width: "100%", maxWidth: 420, padding: 32, marginBottom: 0 }}
      >
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
          <Image
            src="/images/Apna Abhyas Indore EdTech Logo.webp"
            alt="Apna Abhyas Indore"
            width={195}
            height={58}
            style={{ objectFit: "contain", height: "auto", maxHeight: 54 }}
            priority
          />
        </div>

        <h1
          style={{
            margin: "0 0 18px",
            fontSize: "1.4rem",
            color: "#5a0b0d",
            textAlign: "center",
          }}
        >
          {step === "email" ? "Admin Sign In" : "Verify OTP"}
        </h1>

        {error && (
          <div
            style={{
              background: "#fee2e2",
              color: "#991b1b",
              padding: "10px 12px",
              borderRadius: 8,
              fontSize: "0.86rem",
              marginBottom: 14,
              border: "1px solid #fecaca",
            }}
          >
            {error}
          </div>
        )}

        {info && (
          <div
            style={{
              background: "#ecfdf5",
              color: "#065f46",
              padding: "10px 12px",
              borderRadius: 8,
              fontSize: "0.86rem",
              marginBottom: 14,
              border: "1px solid #a7f3d0",
            }}
          >
            {info}
          </div>
        )}

        {step === "email" ? (
          <form onSubmit={handleSendOtp} noValidate style={{ display: "grid", gap: 14 }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  marginBottom: 6,
                  color: "#4a3326",
                }}
              >
                Registered Admin / Staff Email
              </label>
              <input
                type="email"
                className="d-input"
                placeholder="admin@apnaabhyasindore.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn"
              disabled={loading}
              style={{
                width: "100%",
                justifyContent: "center",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                marginTop: 4,
              }}
            >
              {loading ? "Sending OTP..." : "Send Login OTP"}
              {!loading && <FaArrowRight size={12} />}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} noValidate style={{ display: "grid", gap: 14 }}>
            <div style={{ marginBottom: 4 }}>
              <OtpInput
                length={otpLength}
                value={otp}
                onChange={setOtp}
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="btn"
              disabled={loading || otp.length !== otpLength}
              style={{ width: "100%", justifyContent: "center" }}
            >
              {loading ? "Verifying..." : "Verify & Sign In"}
            </button>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "0.82rem",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setInfo("");
                  setError("");
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#6b5344",
                  cursor: "pointer",
                  padding: 0,
                  textDecoration: "underline",
                }}
              >
                Change email
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleSendOtp()}
                style={{
                  background: "none",
                  border: "none",
                  color: "#5a0b0d",
                  fontWeight: 600,
                  cursor: "pointer",
                  padding: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <FaRedoAlt size={10} /> Resend OTP
              </button>
            </div>
          </form>
        )}

        <p
          style={{
            margin: "18px 0 0",
            textAlign: "center",
            fontSize: "0.85rem",
            color: "#6b5344",
          }}
        >
          <Link href="/" style={{ color: "#5a0b0d", fontWeight: 600 }}>
            ← Back to Website
          </Link>
        </p>
      </div>
    </div>
  );
}
