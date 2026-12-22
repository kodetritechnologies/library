"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  FaCamera,
  FaExclamationTriangle,
  FaQrcode,
  FaSignInAlt,
  FaSignOutAlt,
} from "react-icons/fa";
import AdminModal from "@/components/admin/AdminModal";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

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

interface StudentQrAttendanceProps {
  hideTrigger?: boolean;
  openSignal?: number;
}

export default function StudentQrAttendance({
  hideTrigger = false,
  openSignal = 0,
}: StudentQrAttendanceProps = {}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const busyRef = useRef(false);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [preview, setPreview] = useState<ScanPreview | null>(null);
  const [confirming, setConfirming] = useState(false);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (openSignal > 0) {
      void openScanner();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSignal]);

  const closeScanner = () => {
    stopCamera();
    setScannerOpen(false);
    busyRef.current = false;
  };

  const handleDecoded = async (raw: string) => {
    if (busyRef.current) return;
    let isValidLibraryQr = false;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.type === "AAI_LIBRARY_ENTRY") {
        isValidLibraryQr = true;
      }
    } catch {
      if (raw.trim() === "APNA_ABHYAS_LIBRARY") {
        isValidLibraryQr = true;
      }
    }

    if (!isValidLibraryQr) {
      busyRef.current = true;
      notifyError("Invalid QR. Please scan the Apna Abhyas Library Entry QR.");
      setTimeout(() => {
        busyRef.current = false;
      }, 2000);
      return;
    }

    busyRef.current = true;
    stopCamera();
    setScannerOpen(false);

    try {
      const res = await fetch("/api/attendance?lookup=true", {
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.data) {
        notifyError(json?.message || "Failed to check attendance status.");
        busyRef.current = false;
        return;
      }
      setPreview(json.data as ScanPreview);
    } catch {
      notifyError("Network error while checking attendance.");
      busyRef.current = false;
    }
  };

  const scanFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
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
      return;
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  };

  const openScanner = async () => {
    busyRef.current = false;
    setPreview(null);
    setScannerOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
          rafRef.current = requestAnimationFrame(scanFrame);
        }
      }, 60);
    } catch {
      setScannerOpen(false);
      notifyError("Camera access denied or unavailable on this device.");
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
          seatNumber: preview.seatNumber,
          note: "Student QR Self Check-In",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.message || "Check-in failed.");
      } else if (data?.data?.status === "expired_alert") {
        notifyError(data.message || "ALERT: Membership expired! Logged check-in.");
      } else {
        notifySuccess(data.message || "Checked in successfully!");
      }
      setPreview(null);
      busyRef.current = false;
    } catch {
      notifyError("Network error during check-in.");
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
        notifySuccess(data.message || "Checked out successfully!");
      }
      setPreview(null);
      busyRef.current = false;
    } catch {
      notifyError("Network error during check-out.");
    } finally {
      setConfirming(false);
    }
  };

  const isCheckOut = Boolean(preview?.openSession);

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          onClick={openScanner}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 13px",
            borderRadius: 8,
            background: "#fff8eb",
            border: "1px solid #ecd49f",
            color: "#8a5a10",
            fontSize: "0.82rem",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          <FaQrcode size={12} />
          Scan Attendance QR
        </button>
      )}

      {/* Camera Scanner Modal */}
      <AdminModal
        open={scannerOpen}
        onClose={closeScanner}
        title="Scan Library Entry QR"
        subtitle="Point your camera at the reception desk QR code"
        maxWidth={440}
      >
        <div style={{ display: "grid", gap: 12, justifyItems: "center" }}>
          <video
            ref={videoRef}
            playsInline
            muted
            style={{
              width: "100%",
              maxWidth: 340,
              borderRadius: 12,
              border: "2px solid #5a0b0d",
              background: "#1c1210",
            }}
          />
          <canvas ref={canvasRef} style={{ display: "none" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.8rem", color: "#6b5344" }}>
            <FaCamera size={12} /> Scanning automatically...
          </div>
        </div>
      </AdminModal>

      {/* Check-In / Check-Out Confirmation Modal */}
      <AdminModal
        open={Boolean(preview)}
        onClose={() => {
          setPreview(null);
          busyRef.current = false;
        }}
        title={
          isCheckOut
            ? "Confirm Check-Out"
            : preview?.todayCount
              ? "Confirm Check-In Again"
              : "Confirm Check-In"
        }
        subtitle={preview?.customerEmail}
        maxWidth={440}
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
                    Checked in at:{" "}
                    <strong style={{ color: "#166534" }}>
                      {preview.openSession.checkInTime}
                    </strong>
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
                  Your membership expired on {preview.endDate}. Please renew at reception.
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
                onClick={() => {
                  setPreview(null);
                  busyRef.current = false;
                }}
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
    </>
  );
}
