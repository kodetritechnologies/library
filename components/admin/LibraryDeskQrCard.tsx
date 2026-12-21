"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { FaDownload, FaQrcode } from "react-icons/fa";

export const LIBRARY_ENTRY_QR_PAYLOAD = JSON.stringify({
  type: "AAI_LIBRARY_ENTRY",
  code: "APNA_ABHYAS_LIBRARY",
});

export default function LibraryDeskQrCard() {
  const [qrDataUrl, setQrDataUrl] = useState("");

  useEffect(() => {
    QRCode.toDataURL(LIBRARY_ENTRY_QR_PAYLOAD, {
      width: 260,
      margin: 2,
      color: { dark: "#3a0608", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, []);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = "Apna-Abhyas-Library-Entry-QR.png";
    a.click();
  };

  return (
    <div
      style={{
        padding: "12px 14px",
        borderRadius: 10,
        background: "#fffdf9",
        border: "1px solid #e6d8c3",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {qrDataUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrDataUrl}
            alt="Library Entry QR"
            width={58}
            height={58}
            style={{
              borderRadius: 8,
              border: "1px solid #e2cca2",
              background: "#ffffff",
              padding: 3,
              flexShrink: 0,
            }}
          />
        )}
        <strong style={{ color: "#5a0b0d", fontSize: "0.94rem", display: "inline-flex", alignItems: "center", gap: 6 }}>
          <FaQrcode size={13} /> Desk QR
        </strong>
      </div>

      <button
        type="button"
        className="btn sm ghost"
        onClick={handleDownload}
        disabled={!qrDataUrl}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0 }}
      >
        <FaDownload size={11} /> Download
      </button>
    </div>
  );
}
