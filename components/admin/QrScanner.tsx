"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  FaCamera,
  FaExclamationTriangle,
  FaSignInAlt,
  FaSignOutAlt,
  FaStop,
} from "react-icons/fa";
import AdminModal from "./AdminModal";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

interface QrScannerProps {
  onCheckInSuccess: () => void;
}

interface ScanPreview {
  customerEmail: string;
  customerName: string;
  seatNumber: string;
  isExpired: boolean;
  endDate: string;
  hasBooking: boolean;
  todayCount: number;
  openSession: {
    _id: string;
    checkInTime: string;
    date: string;
  } | null;
}

export default function QrScanner({ onCheckInSuccess }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const busyRef = useRef(false);
  const pausedRef = useRef(false);

  const [active, setActive] = useState(false);
  const [preview, setPreview] = useState<ScanPreview | null>(null);
  const [confirming, setConfirming] = useState(false);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const resumeScanning = () => {
    setPreview(null);
    pausedRef.current = false;
    setTimeout(() => {
      busyRef.current = false;
    }, 1200);
  };

  const handleDecoded = async (raw: string) => {
    if (busyRef.current || pausedRef.current) return;
    busyRef.current = true;
    pausedRef.current = true;

    let email = raw.trim();
    let scannedSeat = "";
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.email) email = String(parsed.email).trim();
      if (parsed?.seat) scannedSeat = String(parsed.seat).trim();
    } catch {
      // Plain text email fallback
    }

    try {
      const params = new URLSearchParams({
        lookup: "true",
        customerEmail: email,
      });
      const res = await fetch(`/api/attendance?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.data) {
        notifyError(json?.message || "Failed to look up student pass.");
        resumeScanning();
        return;
      }

      const data = json.data as ScanPreview;
      if (!data.seatNumber && scannedSeat && scannedSeat !== "Auto") {
        data.seatNumber = scannedSeat;
      }
      setPreview(data);
    } catch {
      notifyError("Network error while checking pass.");
      resumeScanning();
    }
  };

  const handleConfirmCheckIn = async () => {
    if (!preview) return;
    setConfirming(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerEmail: preview.customerEmail,
          customerName: preview.customerName,
          seatNumber: preview.seatNumber,
          note: "QR Pass Check-In",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Check-in failed.");
      } else if (data?.data?.status === "expired_alert") {
        notifyError(data.message || "ALERT: Membership expired! Logged check-in.");
        onCheckInSuccess();
      } else {
        notifySuccess(data.message || `Checked in ${preview.customerName}!`);
        onCheckInSuccess();
      }
      resumeScanning();
    } catch {
      notifyError("Network error during check-in.");
      resumeScanning();
    } finally {
      setConfirming(false);
    }
  };

  const handleConfirmCheckOut = async () => {
    if (!preview?.openSession) return;
    setConfirming(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: preview.openSession._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Check-out failed.");
      } else {
        notifySuccess(data.message || `Checked out ${preview.customerName}!`);
        onCheckInSuccess();
      }
      resumeScanning();
    } catch {
      notifyError("Network error during check-out.");
      resumeScanning();
    } finally {
      setConfirming(false);
    }
  };

  const scanFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (
      pausedRef.current ||
      !video ||
      !canvas ||
      video.readyState !== video.HAVE_ENOUGH_DATA
    ) {
      rafRef.current = requestAnimationFrame(scanFrame);
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(img.data, img.width, img.height, {
      inversionAttempts: "dontInvert",
    });
    if (code?.data) {
      handleDecoded(code.data);
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      pausedRef.current = false;
      busyRef.current = false;
      setActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
          rafRef.current = requestAnimationFrame(scanFrame);
        }
      }, 50);
    } catch {
      notifyError("Camera access denied or unavailable on this device.");
    }
  };

  const isCheckOut = Boolean(preview?.openSession);

  return (
    <div
      style={{
        padding: "12px 14px",
        borderRadius: 10,
        background: "#faf7f2",
        border: "1px solid #eadfcd",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <strong style={{ color: "#5a0b0d", fontSize: "0.94rem", display: "inline-flex", alignItems: "center", gap: 6 }}>
          <FaCamera size={13} /> QR Scanner
        </strong>
        {!active ? (
          <button type="button" className="btn sm" onClick={startCamera}>
            <FaCamera size={12} /> Start
          </button>
        ) : (
          <button type="button" className="btn sm danger" onClick={stopCamera}>
            <FaStop size={12} /> Stop
          </button>
        )}
      </div>

      {active && (
        <div style={{ marginTop: 12, display: "flex", justifyContent: "center" }}>
          <video
            ref={videoRef}
            playsInline
            muted
            style={{
              width: "100%",
              maxWidth: 340,
              borderRadius: 10,
              border: "2px solid #5a0b0d",
            }}
          />
          <canvas ref={canvasRef} style={{ display: "none" }} />
        </div>
      )}

      {/* Confirmation Modal */}
      <AdminModal
        open={Boolean(preview)}
        onClose={resumeScanning}
        title={isCheckOut ? "Confirm Check-Out" : preview?.todayCount ? "Confirm Check-In Again" : "Confirm Check-In"}
        subtitle={preview?.customerEmail}
        maxWidth={460}
      >
        {preview && (
          <div style={{ display: "grid", gap: 14 }}>
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 10,
                background: "#faf7f2",
                border: "1px solid #eadfcd",
                display: "grid",
                gap: 6,
                fontSize: "0.88rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <strong style={{ fontSize: "1.02rem", color: "#2b1d16" }}>
                  {preview.customerName}
                </strong>
                {preview.seatNumber && (
                  <span
                    style={{
                      padding: "2px 9px",
                      borderRadius: 6,
                      background: "#f5ebd9",
                      border: "1px solid #e2cca2",
                      color: "#5a0b0d",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                    }}
                  >
                    {preview.seatNumber}
                  </span>
                )}
              </div>

              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: "0.8rem", color: "#6b5344" }}>
                <span>
                  Today&apos;s entries: <strong>{preview.todayCount}</strong>
                </span>
                {preview.openSession && (
                  <span>
                    Checked in at: <strong style={{ color: "#166534" }}>{preview.openSession.checkInTime}</strong>
                  </span>
                )}
              </div>
            </div>

            {preview.isExpired && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 12px",
                  borderRadius: 8,
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                }}
              >
                <FaExclamationTriangle size={14} style={{ flexShrink: 0 }} />
                <span>
                  Membership expired on {preview.endDate}. Please remind the student to renew.
                </span>
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                paddingTop: 12,
                borderTop: "1px solid #efe4d7",
              }}
            >
              <button
                type="button"
                className="btn sm ghost"
                disabled={confirming}
                onClick={resumeScanning}
              >
                Cancel
              </button>

              {isCheckOut ? (
                <button
                  type="button"
                  className="btn sm danger"
                  disabled={confirming}
                  onClick={handleConfirmCheckOut}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <FaSignOutAlt size={12} />
                  {confirming ? "Checking out..." : "Check Out"}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn sm"
                  disabled={confirming}
                  onClick={handleConfirmCheckIn}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <FaSignInAlt size={12} />
                  {confirming
                    ? "Checking in..."
                    : preview.todayCount > 0
                      ? "Check In Again"
                      : "Check In"}
                </button>
              )}
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
