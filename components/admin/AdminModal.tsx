"use client";

import { useEffect } from "react";
import { FaTimes } from "react-icons/fa";

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: number;
  children: React.ReactNode;
}

export default function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 680,
  children,
}: AdminModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="rev-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{ padding: 16 }}
    >
      <div
        className="rev-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth,
          width: "100%",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div className="rev-modal-head" style={{ flexShrink: 0 }}>
          <div style={{ minWidth: 0 }}>
            <h3
              style={{
                margin: 0,
                fontSize: "1.06rem",
                fontWeight: 700,
                color: "#5a0b0d",
              }}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: "0.78rem",
                  color: "#7c6252",
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            className="cust-btn cust-btn--delete cust-icon-btn"
            aria-label="Close modal"
            title="Close"
            onClick={onClose}
          >
            <FaTimes size={13} />
          </button>
        </div>

        <div
          style={{
            overflowY: "auto",
            flex: 1,
            padding: "18px 22px",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
