"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Armchair,
  ArrowRight,
  ArrowUp,
  Calendar,
  Clock,
  Crown,
  PlugZap,
  Sparkles,
  Star,
  Wifi,
} from "lucide-react";
import { SHIFT_OPTIONS, getTodayIso } from "@/lib/booking-utils";
import "./seats.css";

interface PublicSeat {
  _id: string;
  seatNumber: string;
  room: string;
  type: "Regular" | "Premium";
  features?: string[];
  isActive: boolean;
  occupied: boolean;
}

interface Summary {
  total: number;
  occupied: number;
  available: number;
  inactive: number;
}

interface PlanOption {
  _id: string;
  name: string;
  price: number;
  duration: string;
  billingPeriod?: string;
}

// Pixel-measured exact centers of all 40 double-sided oak cubicles in /images/seats-floorplan-bg.webp (1344x756)
const LEFT_X = [16.4, 23.01, 29.62, 36.22, 42.83];
const RIGHT_X = [57.32, 63.93, 70.54, 77.14, 83.75];
const DESK_SLOTS: Array<{ x: number; y: number }> = [
  // Top island — upper side (26.46% - 33.33%)
  ...LEFT_X.map((x) => ({ x, y: 29.9 })),
  ...RIGHT_X.map((x) => ({ x, y: 29.9 })),
  // Top island — lower side (34.13% - 40.74%)
  ...LEFT_X.map((x) => ({ x, y: 37.4 })),
  ...RIGHT_X.map((x) => ({ x, y: 37.4 })),
  // Bottom island — upper side (61.38% - 67.99%)
  ...LEFT_X.map((x) => ({ x, y: 64.7 })),
  ...RIGHT_X.map((x) => ({ x, y: 64.7 })),
  // Bottom island — lower side (69.58% - 72.75%)
  ...LEFT_X.map((x) => ({ x, y: 71.2 })),
  ...RIGHT_X.map((x) => ({ x, y: 71.2 })),
];

export default function PublicSeatsPage() {
  const [seats, setSeats] = useState<PublicSeat[]>([]);
  const [rooms, setRooms] = useState<string[]>([]);
  const [summary, setSummary] = useState<Summary>({
    total: 0,
    occupied: 0,
    available: 0,
    inactive: 0,
  });
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [facilityNames, setFacilityNames] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(getTodayIso());
  const [shiftOptions, setShiftOptions] = useState<string[]>([...SHIFT_OPTIONS]);
  const [selectedShift, setSelectedShift] = useState<string>(SHIFT_OPTIONS[0]);

  useEffect(() => {
    fetch("/api/shifts?active=true&count=50", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const docs: { name: string; startTime: string; endTime: string }[] =
          j?.data?.data || [];
        if (docs.length > 0) {
          const labels = docs.map(
            (s) => `${s.name} (${s.startTime} - ${s.endTime})`
          );
          setShiftOptions(labels);
          setSelectedShift((prev) => (labels.includes(prev) ? prev : labels[0]));
        }
      })
      .catch(() => {});
  }, []);
  const [selectedRoom, setSelectedRoom] = useState("All");
  const [selectedSeat, setSelectedSeat] = useState<PublicSeat | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/plans?active=true&count=20")
      .then((r) => r.json())
      .then((j) => setPlans(j?.data?.data || []))
      .catch(() => {});
    fetch("/api/facilities?active=true&count=6", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const list: { name?: string }[] = j?.data?.data || [];
        setFacilityNames(list.map((f) => String(f.name || "").trim()).filter(Boolean));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (selectedShift) params.set("shift", selectedShift);
    if (selectedRoom !== "All") params.set("room", selectedRoom);

    fetch(`/api/seats?${params.toString()}`)
      .then((r) => r.json())
      .then((j) => {
        if (!active) return;
        const list: PublicSeat[] = j?.data?.seats || [];
        setSeats(list);
        setRooms(j?.data?.rooms || []);
        setSummary(
          j?.data?.summary || { total: 0, occupied: 0, available: 0, inactive: 0 }
        );
        setSelectedSeat((prev) => {
          if (prev) {
            const refreshed = list.find((s) => s._id === prev._id);
            if (refreshed) return refreshed;
          }
          return list.find((s) => s.isActive && !s.occupied) || list[0] || null;
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedShift, selectedRoom]);

  const floorSeats = useMemo(() => seats.slice(0, DESK_SLOTS.length), [seats]);
  const extraSeats = useMemo(() => seats.slice(DESK_SLOTS.length), [seats]);

  const startingPrice = useMemo(() => {
    if (plans.length === 0) return { price: 600, period: "Month" };
    const sorted = [...plans].sort((a, b) => a.price - b.price);
    const chosen =
      selectedSeat?.type === "Premium"
        ? sorted[sorted.length - 1]
        : sorted[0];
    return {
      price: chosen.price,
      period: chosen.billingPeriod || "Month",
    };
  }, [plans, selectedSeat]);

  const bookHref = selectedSeat
    ? `/dashboard/bookings?seat=${encodeURIComponent(selectedSeat.seatNumber)}&shift=${encodeURIComponent(selectedShift)}&date=${encodeURIComponent(selectedDate)}`
    : "/dashboard/bookings";

  const selectedStatus = !selectedSeat
    ? "available"
    : !selectedSeat.isActive
      ? "maint"
      : selectedSeat.occupied
        ? "occupied"
        : "available";

  return (
    <main className="seats-page">
      <section className="seats-hero">
        <div className="seats-hero-content">
          <span className="seats-eyebrow">LIVE SEAT AVAILABILITY</span>

          <h1>
            Book Your
            <span> Study Seat</span>
          </h1>

          <div className="seats-underline" />

          <p>
            Choose your preferred shift, inspect live availability on our
            floorplan, and reserve your favourite peaceful study seat today.
          </p>

          <a href="#seat-map" className="seats-primary-btn">
            View Seat Map <ArrowRight size={17} />
          </a>

          <div className="seats-hero-note">
            <Star size={16} fill="currentColor" />
            Study Better. Grow Better.
          </div>
        </div>

        <div className="seats-hero-image">
          <Image
            src="/images/seats-hero.webp"
            alt="Apna Abhyas Indore study cubicles"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
          />
        </div>
      </section>

      <div className="seats-shell" id="seat-map">
        {/* Top Stats + Filters */}
        <div className="seats-topbar">
          <div className="seats-stats-card">
            <div className="seats-stat">
              <div className="seats-stat-icon">
                <Armchair size={20} />
              </div>
              <div>
                <span className="seats-stat-label">Total Seats</span>
                <span className="seats-stat-val">{summary.total}</span>
              </div>
            </div>

            <div className="seats-stat">
              <span className="seats-dot seats-dot--available" />
              <div>
                <span className="seats-stat-label">Available</span>
                <span className="seats-stat-val">{summary.available}</span>
              </div>
            </div>

            <div className="seats-stat">
              <span className="seats-dot seats-dot--booked" />
              <div>
                <span className="seats-stat-label">Occupied</span>
                <span className="seats-stat-val">{summary.occupied}</span>
              </div>
            </div>

            <div className="seats-stat">
              <span className="seats-dot seats-dot--maint" />
              <div>
                <span className="seats-stat-label">Maintenance</span>
                <span className="seats-stat-val">{summary.inactive}</span>
              </div>
            </div>
          </div>

          <div className="seats-filters-card">
            <div className="seats-filter-item">
              <Calendar size={18} />
              <div className="seats-filter-meta">
                <span>Select Date</span>
                <input
                  type="date"
                  value={selectedDate}
                  min={getTodayIso()}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>
            </div>

            <div className="seats-filter-item">
              <Clock size={18} />
              <div className="seats-filter-meta">
                <span>Time Slot</span>
                <select
                  value={selectedShift}
                  onChange={(e) => setSelectedShift(e.target.value)}
                >
                  {shiftOptions.map((shift) => (
                    <option key={shift} value={shift}>
                      {shift}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Room Filter Pills */}
        {rooms.length > 1 && (
          <div className="seats-room-tabs">
            <button
              type="button"
              className={`seats-room-tab ${selectedRoom === "All" ? "active" : ""}`}
              onClick={() => setSelectedRoom("All")}
            >
              All Rooms
            </button>
            {rooms.map((r) => (
              <button
                key={r}
                type="button"
                className={`seats-room-tab ${selectedRoom === r ? "active" : ""}`}
                onClick={() => setSelectedRoom(r)}
              >
                {r}
              </button>
            ))}
          </div>
        )}

        {/* Main Floorplan + Selected Seat Sidebar */}
        <div className="seats-main-grid">
          <div>
            <div className="fp-photo-stage">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/seats-floorplan-bg.webp"
                alt="Study hall top-down floorplan"
                className="fp-photo-img"
              />

              {!loading &&
                floorSeats.map((seat, idx) => {
                  const slot = DESK_SLOTS[idx];
                  const status = !seat.isActive
                    ? "maint"
                    : seat.occupied
                      ? "occupied"
                      : "available";
                  const isSelected = selectedSeat?._id === seat._id;

                  return (
                    <button
                      key={seat._id}
                      type="button"
                      className={`fp-seat-overlay fp-seat-overlay--${status} ${isSelected ? "fp-seat-overlay--selected" : ""}`}
                      style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                      onClick={() => setSelectedSeat(seat)}
                      title={`${seat.seatNumber} — ${seat.room} (${status})`}
                    >
                      {seat.type === "Premium" && (
                        <span className="fp-crown" title="Premium Seat">
                          <Crown size={9} />
                        </span>
                      )}
                      <span>{seat.seatNumber}</span>
                    </button>
                  );
                })}

              {loading && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "rgba(255,255,255,0.68)",
                    fontWeight: 700,
                    color: "#5a0b0d",
                  }}
                >
                  Loading live seats...
                </div>
              )}

              <div className="fp-photo-entrance">
                <ArrowUp size={18} strokeWidth={2.6} />
                <span>Entrance</span>
              </div>
            </div>

            {extraSeats.length > 0 && (
              <div className="fp-overflow-box">
                <div className="fp-overflow-title">Additional Seats</div>
                <div className="fp-overflow-grid">
                  {extraSeats.map((seat) => {
                    const status = !seat.isActive
                      ? "maint"
                      : seat.occupied
                        ? "occupied"
                        : "available";
                    const isSelected = selectedSeat?._id === seat._id;
                    return (
                      <button
                        key={seat._id}
                        type="button"
                        className={`fp-overflow-btn fp-seat-overlay--${status} ${isSelected ? "fp-seat-overlay--selected" : ""}`}
                        onClick={() => setSelectedSeat(seat)}
                        title={`${seat.seatNumber} — ${seat.room} (${status})`}
                      >
                        {seat.seatNumber}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="seats-legend">
              <span className="seats-legend-item">
                <span className="seats-dot seats-dot--available" /> Available
              </span>
              <span className="seats-legend-item">
                <span className="seats-dot seats-dot--booked" /> Occupied
              </span>
              <span className="seats-legend-item">
                <span className="seats-dot seats-dot--maint" /> Maintenance
              </span>
              <span className="seats-legend-item">
                <Crown size={14} color="#c6922c" /> Premium Seat
              </span>
            </div>
          </div>

          {/* Right Selected Seat Card */}
          <aside className="seats-side-card">
            <div className="seats-side-head">
              <h2>Selected Seat</h2>
              {selectedSeat && (
                <span className="seats-tier-badge">
                  {selectedSeat.type === "Premium" ? "Premium" : "Standard"}
                </span>
              )}
            </div>

            <div className="seats-side-body">
              {selectedSeat ? (
                <>
                  <div className="seats-selected-box">
                    <div className="seats-selected-row">
                      <div className="seats-selected-icon-ring">
                        <Armchair size={26} />
                      </div>
                      <div className="seats-selected-text">
                        <span className="seats-selected-code">
                          {selectedSeat.seatNumber}
                        </span>
                        <span className="seats-selected-room">
                          {selectedSeat.room}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`seats-status-pill seats-status-pill--${selectedStatus}`}
                    >
                      {selectedStatus === "available"
                        ? "Available Now"
                        : selectedStatus === "occupied"
                          ? "Occupied"
                          : "Under Maintenance"}
                    </span>
                  </div>

                  <div className="seats-meta-strip">
                    <div className="seats-meta-chip">
                      <span>Date</span>
                      <strong>{selectedDate}</strong>
                    </div>
                    <div className="seats-meta-chip">
                      <span>Shift</span>
                      <strong title={selectedShift}>
                        {selectedShift.split("(")[0].trim()}
                      </strong>
                    </div>
                  </div>

                  {(() => {
                    const seatFeats =
                      selectedSeat.features && selectedSeat.features.length > 0
                        ? selectedSeat.features
                        : facilityNames;
                    if (seatFeats.length === 0) return null;
                    return (
                      <ul className="seats-features-list">
                        {seatFeats.map((feat, idx) => (
                          <li key={`${feat}-${idx}`}>
                            <span className="seats-feat-icon">
                              {idx === 0 ? (
                                <Star size={14} />
                              ) : idx === 1 ? (
                                <PlugZap size={14} />
                              ) : idx === 2 ? (
                                <Wifi size={14} />
                              ) : (
                                <Sparkles size={14} />
                              )}
                            </span>
                            {feat}
                          </li>
                        ))}
                      </ul>
                    );
                  })()}

                  <div className="seats-price-box">
                    <span>Starting Plan</span>
                    <div>
                      <strong>
                        ₹{startingPrice.price.toLocaleString("en-IN")}
                      </strong>{" "}
                      <small>/ {startingPrice.period}</small>
                    </div>
                  </div>

                  {selectedStatus === "available" ? (
                    <>
                      <Link href={bookHref} className="seats-book-btn">
                        <Calendar size={17} /> Book This Seat <ArrowRight size={17} />
                      </Link>
                      <p className="seats-trust-note">
                        Instant confirmation via Razorpay • Free seat hold
                      </p>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="seats-book-btn seats-book-btn--disabled"
                      disabled
                    >
                      Currently{" "}
                      {selectedStatus === "occupied" ? "Occupied" : "Unavailable"}
                    </button>
                  )}
                </>
              ) : (
                <p className="seats-empty">
                  Click any seat on the floorplan to inspect availability.
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
