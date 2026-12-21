"use client";

import { useRef } from "react";

interface OtpInputProps {
  length: number;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export default function OtpInput({
  length,
  value,
  onChange,
  disabled = false,
}: OtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] || "");

  const focusBox = (index: number) => {
    const clamped = Math.max(0, Math.min(length - 1, index));
    inputRefs.current[clamped]?.focus();
  };

  const handleChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = digits.slice();
      next[index] = "";
      onChange(next.join(""));
      return;
    }

    const next = digits.slice();
    if (clean.length > 1) {
      for (let i = 0; i < clean.length && index + i < length; i++) {
        next[index + i] = clean[i];
      }
      onChange(next.join(""));
      focusBox(Math.min(index + clean.length, length - 1));
      return;
    }

    next[index] = clean[0];
    onChange(next.join(""));
    if (index < length - 1) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = digits.slice();
        next[index] = "";
        onChange(next.join(""));
      } else if (index > 0) {
        e.preventDefault();
        const next = digits.slice();
        next[index - 1] = "";
        onChange(next.join(""));
        focusBox(index - 1);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === "ArrowRight" && index < length - 1) {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    focusBox(Math.min(pasted.length, length - 1));
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        gap: length === 6 ? 8 : 12,
      }}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={length}
          value={digit}
          disabled={disabled}
          autoFocus={index === 0}
          aria-label={`OTP digit ${index + 1}`}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.currentTarget.select()}
          style={{
            width: length === 6 ? 44 : 52,
            height: 52,
            textAlign: "center",
            fontSize: "1.35rem",
            fontWeight: 700,
            color: "#4a0e10",
            background: digit ? "#fffdf9" : "#ffffff",
            border: digit ? "1.5px solid #b47d1e" : "1.5px solid #dccdc0",
            borderRadius: 12,
            outline: "none",
            boxShadow: digit
              ? "0 4px 12px rgba(180, 125, 30, 0.14)"
              : "0 2px 6px rgba(61, 6, 8, 0.04)",
            transition: "border-color 0.16s ease, box-shadow 0.16s ease",
          }}
        />
      ))}
    </div>
  );
}
