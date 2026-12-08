"use client";

import { useState } from "react";
import { X, UserRound, Mail, Lock, ArrowRight } from "lucide-react";
import "../public/assets/authModal.css"

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: () => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  onLogin,
}: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");

  if (!isOpen) return null;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();


    onLogin();
  };

  return (
    <div className="auth-modal-overlay" onClick={onClose}>
      <div
        className="auth-modal"
        onClick={(event) => event.stopPropagation()}
      >

        <button
          type="button"
          className="auth-modal-close"
          onClick={onClose}
          aria-label="Close authentication modal"
        >
          <X size={21} />
        </button>

        <div className="auth-modal-brand">
          <UserRound size={30} />
        </div>

        <h2>
          {activeTab === "login" ? "Welcome Back!" : "Create Your Account"}
        </h2>

        <p className="auth-modal-subtitle">
          {activeTab === "login"
            ? "Sign in to continue your learning journey"
            : "Join Vikramaditya Library today"}
        </p>


        <div className="auth-modal-tabs">
          <button
            type="button"
            className={activeTab === "login" ? "active" : ""}
            onClick={() => setActiveTab("login")}
          >
            Sign In
          </button>

          <button
            type="button"
            className={activeTab === "signup" ? "active" : ""}
            onClick={() => setActiveTab("signup")}
          >
            Sign Up
          </button>
        </div>


        <form className="auth-modal-form" onSubmit={handleSubmit}>

          {activeTab === "signup" && (
            <div className="auth-input-group">
              <UserRound size={18} />

              <input
                type="text"
                name="name"
                placeholder="Full Name"
                autoComplete="name"
                required
              />
            </div>
          )}

          <div className="auth-input-group">
            <Mail size={18} />

            <input
              type="email"
              name="email"
              placeholder="Email Address"
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-input-group">
            <Lock size={18} />

            <input
              type="password"
              name="password"
              placeholder="Password"
              autoComplete={
                activeTab === "login"
                  ? "current-password"
                  : "new-password"
              }
              minLength={6}
              required
            />
          </div>

          {activeTab === "login" && (
            <div className="auth-forgot-password">
              <a href="/forgot-password">
                Forgot Password?
              </a>
            </div>
          )}

          <button type="submit" className="auth-submit-button">
            {activeTab === "login" ? "Sign In" : "Create Account"}
            <ArrowRight size={18} />
          </button>

        </form>

        <div className="auth-modal-footer">
          {activeTab === "login" ? (
            <>
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => setActiveTab("signup")}
              >
                Sign Up
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setActiveTab("login")}
              >
                Sign In
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
}