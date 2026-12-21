"use client";

import { useState } from "react";
import Image from "next/image";
import { X, Mail, Phone, ArrowRight } from "lucide-react";
import OtpInput from "./OtpInput";
import { isValidEmail } from "@/lib/settings-validation";
import "../public/assets/authModal.css";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  role?: string;
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: AuthUser) => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  onLogin,
}: AuthModalProps) {
  const [step, setStep] = useState<"request" | "verify">("request");
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [otpLength, setOtpLength] = useState(4);
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const trimmed = identifier.trim();
  const isEmailInput = trimmed.includes("@");
  const cleanPhone = isEmailInput ? "" : trimmed.replace(/\D/g, "").slice(-10);
  const cleanEmail = isEmailInput ? trimmed.toLowerCase() : "";

  const resetAndClose = () => {
    setStep("request");
    setOtp("");
    setInfo("");
    setError("");
    onClose();
  };

  const handleSendOtp = async (event?: React.FormEvent) => {
    if (event) event.preventDefault();
    setError("");
    setInfo("");

    if (!trimmed) {
      setError("Please enter your mobile number or email.");
      return;
    }
    if (isEmailInput && !isValidEmail(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!isEmailInput && cleanPhone.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanPhone, email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Could not send OTP");
        return;
      }
      setInfo(data.message || "OTP sent!");
      setOtpLength(data.otpLength === 6 ? 6 : 4);
      setOtp("");
      setStep("verify");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanPhone, email: cleanEmail, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Invalid OTP");
        return;
      }
      setStep("request");
      setOtp("");
      setInfo("");
      onLogin(data.user);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-modal-overlay" onClick={resetAndClose}>
      <div
        className="auth-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="auth-modal-close"
          onClick={resetAndClose}
          aria-label="Close authentication modal"
        >
          <X size={21} />
        </button>

        <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
          <Image
            src="/images/Apna Abhyas Indore EdTech Logo.png"
            alt="Apna Abhyas Indore"
            width={190}
            height={58}
            style={{ objectFit: "contain", height: "auto", maxHeight: 54 }}
            priority
          />
        </div>

        <h2>{step === "request" ? "Login / Sign Up" : "Verify OTP"}</h2>

        {step === "verify" && (
          <p className="auth-modal-subtitle">
            {cleanPhone || cleanEmail}
          </p>
        )}

        {error && (
          <p
            style={{
              color: "#b91c1c",
              background: "#fee2e2",
              padding: "8px 12px",
              borderRadius: "8px",
              fontSize: "0.86rem",
              marginBottom: "12px",
              textAlign: "center",
            }}
          >
            {error}
          </p>
        )}

        {info && (
          <p
            style={{
              color: "#166534",
              background: "#dcfce7",
              padding: "8px 12px",
              borderRadius: "8px",
              fontSize: "0.85rem",
              marginBottom: "12px",
              textAlign: "center",
            }}
          >
            {info}
          </p>
        )}

        {step === "request" ? (
          <form className="auth-modal-form" onSubmit={handleSendOtp} noValidate>
            <div className="auth-input-group">
              {isEmailInput ? <Mail size={18} /> : <Phone size={18} />}
              <input
                type="text"
                placeholder="Mobile Number or Email"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (error) setError("");
                }}
                autoComplete="username"
                autoFocus
              />
            </div>

            <button
              type="submit"
              className="auth-submit-button"
              disabled={loading}
            >
              {loading ? "Sending OTP..." : "Send OTP"}
              <ArrowRight size={18} />
            </button>
          </form>
        ) : (
          <form className="auth-modal-form" onSubmit={handleVerifyOtp}>
            <div style={{ margin: "6px 0 8px" }}>
              <OtpInput
                length={otpLength}
                value={otp}
                onChange={setOtp}
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="auth-submit-button"
              disabled={loading || otp.length !== otpLength}
            >
              {loading ? "Verifying..." : "Verify & Continue"}
              <ArrowRight size={18} />
            </button>

            <div className="auth-modal-footer" style={{ marginTop: 12 }}>
              <button
                type="button"
                onClick={() => handleSendOtp()}
                disabled={loading}
              >
                Resend OTP
              </button>{" "}
              •{" "}
              <button
                type="button"
                onClick={() => {
                  setStep("request");
                  setOtp("");
                  setError("");
                  setInfo("");
                }}
              >
                Change
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
