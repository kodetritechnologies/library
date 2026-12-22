"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  UserRound,
  ChevronDown,
  User,
  CreditCard,
  LayoutDashboard,
  LogOut,
  QrCode,
} from "lucide-react";

interface ProfileDropdownProps {
  userName?: string;
  userEmail?: string;
  avatar?: string;
  onAttendance?: () => void;
  onLogout: () => void;
}

export default function ProfileDropdown({
  userName = "Library Member",
  userEmail = "member@example.com",
  avatar,
  onAttendance,
  onLogout,
}: ProfileDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const handleAttendance = () => {
    setIsOpen(false);
    onAttendance?.();
  };

  const handleLogout = () => {
    setIsOpen(false);
    onLogout();
  };

  return (
    <div className="profile-dropdown-wrapper" ref={dropdownRef}>


      <button
        type="button"
        className={`profile-trigger ${isOpen ? "profile-trigger-active" : ""}`}
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
        aria-label="Profile menu"
        style={
          avatar
            ? {
                padding: 0,
                overflow: "hidden",
                border: "2px solid #E8C9AE",
                background: "transparent",
              }
            : undefined
        }
      >
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt={userName}
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              objectFit: "cover",
              display: "block",
            }}
          />
        ) : (
          <>
            <UserRound size={20} />
            <ChevronDown
              size={15}
              className={`profile-trigger-chevron ${
                isOpen ? "profile-chevron-open" : ""
              }`}
            />
          </>
        )}
      </button>


      {isOpen && (
        <div className="profile-menu">

          <div className="profile-menu-header">

            <div className="profile-avatar" style={{ overflow: "hidden", padding: avatar ? 0 : undefined }}>
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatar}
                  alt={userName}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <UserRound size={23} />
              )}
            </div>

            <div className="profile-user-info">
              <strong>{userName}</strong>
              <span>{userEmail}</span>
            </div>

          </div>

          <div className="profile-menu-links">

            <Link
              href="/dashboard/profile"
              className="profile-menu-item"
              onClick={() => setIsOpen(false)}
            >
              <User size={18} />
              <span>My Profile</span>
            </Link>

            <Link
              href="/dashboard/bookings"
              className="profile-menu-item"
              onClick={() => setIsOpen(false)}
            >
              <CreditCard size={18} />
              <span>My Bookings</span>
            </Link>

            <Link
              href="/dashboard"
              className="profile-menu-item"
              onClick={() => setIsOpen(false)}
            >
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </Link>

            {onAttendance && (
              <button
                type="button"
                className="profile-menu-item"
                onClick={handleAttendance}
              >
                <QrCode size={18} />
                <span>Attendance</span>
              </button>
            )}

          </div>

          <div className="profile-menu-footer">

            <button
              type="button"
              className="profile-menu-item profile-logout"
              onClick={handleLogout}
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>

          </div>

        </div>
      )}

    </div>
  );
}