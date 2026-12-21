"use client";

import { useEffect, useState } from "react";
import { confirmDelete } from "@/lib/helpers/confirm";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import AdminModal from "./AdminModal";
import {
  FaChair,
  FaCheckCircle,
  FaClock,
  FaCrown,
  FaDoorOpen,
  FaLayerGroup,
  FaPlus,
  FaTimes,
  FaTools,
  FaTrash,
  FaUser,
  FaUserCheck,
} from "react-icons/fa";

import { formatWhatsAppUrl, getShiftBadge } from "@/lib/booking-utils";

interface SeatBookingInfo {
  _id: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shift: string;
  planName: string;
  startDate: string;
  endDate?: string;
  paymentStatus?: string;
}

interface SeatItem {
  _id: string;
  seatNumber: string;
  room: string;
  type: "Regular" | "Premium";
  features?: string[];
  isActive: boolean;
  occupied: boolean;
  booking: SeatBookingInfo | null;
  bookings?: SeatBookingInfo[];
}

interface Summary {
  total: number;
  occupied: number;
  available: number;
  inactive: number;
}

export default function SeatRoomManager() {
  const [seats, setSeats] = useState<SeatItem[]>([]);
  const [rooms, setRooms] = useState<string[]>([]);
  const [shiftOptions, setShiftOptions] = useState<string[]>([]);
  const [summary, setSummary] = useState<Summary>({
    total: 0,
    occupied: 0,
    available: 0,
    inactive: 0,
  });
  const [shiftFilter, setShiftFilter] = useState("All");
  const [roomFilter, setRoomFilter] = useState("All");
  const [selectedSeat, setSelectedSeat] = useState<SeatItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  // Add seat form
  const [showAdd, setShowAdd] = useState(false);
  const [addMode, setAddMode] = useState<"single" | "bulk">("single");
  const [seatNumber, setSeatNumber] = useState("");
  const [prefix, setPrefix] = useState("S-");
  const [startNo, setStartNo] = useState("13");
  const [endNo, setEndNo] = useState("20");
  const [roomName, setRoomName] = useState("Main Study Hall");
  const [seatType, setSeatType] = useState<"Regular" | "Premium">("Regular");
  const [seatFeatures, setSeatFeatures] = useState("");
  const [editFeatures, setEditFeatures] = useState("");
  const [savingFeatures, setSavingFeatures] = useState(false);

  useEffect(() => {
    fetch("/api/shifts?active=true&count=50", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        const list: { name: string; startTime: string; endTime: string }[] =
          json?.data?.data || [];
        setShiftOptions(
          list.map((s) => `${s.name} (${s.startTime} - ${s.endTime})`)
        );
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (shiftFilter !== "All") params.set("shift", shiftFilter);
    if (roomFilter !== "All") params.set("room", roomFilter);

    fetch(`/api/seats?${params.toString()}`)
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        const data = json?.data;
        if (data) {
          setSeats(data.seats || []);
          setRooms(data.rooms || []);
          setSummary(
            data.summary || { total: 0, occupied: 0, available: 0, inactive: 0 }
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [shiftFilter, roomFilter, refreshTick]);

  const reload = () => setRefreshTick((t) => t + 1);

  const occupancyPct =
    summary.total - summary.inactive > 0
      ? Math.round((summary.occupied / (summary.total - summary.inactive)) * 100)
      : 0;

  const bulkCount =
    Number(endNo) >= Number(startNo) && Number(startNo) > 0
      ? Number(endNo) - Number(startNo) + 1
      : 0;

  const handleAddSeat = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload =
      addMode === "bulk"
        ? {
            mode: "bulk",
            prefix,
            startNo: Number(startNo),
            endNo: Number(endNo),
            room: roomName,
            type: seatType,
            features: seatFeatures,
          }
        : {
            mode: "single",
            seatNumber,
            room: roomName,
            type: seatType,
            features: seatFeatures,
          };

    try {
      const res = await fetch("/api/seats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notifySuccess(data.message || "Seat added successfully.");
        setSeatNumber("");
        setSeatFeatures("");
        setShowAdd(false);
        reload();
      } else {
        notifyError(data.message || "Failed to add seat.");
      }
    } catch {
      notifyError("Network error while adding seat.");
    }
  };

  const handleToggleActive = async (seat: SeatItem) => {
    try {
      const res = await fetch(`/api/seats/${seat._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !seat.isActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const nextActive = !seat.isActive;
        setSelectedSeat({ ...seat, isActive: nextActive });
        notifySuccess(
          data.message ||
            (nextActive
              ? `Seat ${seat.seatNumber} marked available.`
              : `Seat ${seat.seatNumber} moved to maintenance.`)
        );
        reload();
      } else {
        notifyError(data.message || "Failed to update seat status.");
      }
    } catch {
      notifyError("Network error while updating seat.");
    }
  };

  const handleSaveFeatures = async () => {
    if (!selectedSeat) return;
    setSavingFeatures(true);
    try {
      const parsed = editFeatures
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean);
      const res = await fetch(`/api/seats/${selectedSeat._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features: parsed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSelectedSeat({ ...selectedSeat, features: parsed });
        notifySuccess("Seat features updated!");
        reload();
      } else {
        notifyError(data.message || "Failed to update features.");
      }
    } catch {
      notifyError("Network error while updating features.");
    } finally {
      setSavingFeatures(false);
    }
  };

  const handleDeleteSeat = async (seat: SeatItem) => {
    const ok = await confirmDelete(`seat ${seat.seatNumber}`);
    if (!ok) return;
    try {
      const res = await fetch(`/api/seats/${seat._id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSelectedSeat(null);
        notifySuccess(data.message || `Seat ${seat.seatNumber} removed.`);
        reload();
      } else {
        notifyError(data.message || "Failed to remove seat.");
      }
    } catch {
      notifyError("Network error while removing seat.");
    }
  };

  const grouped = seats.reduce<Record<string, SeatItem[]>>((acc, s) => {
    const key = s.room || "Main Study Hall";
    if (!acc[key]) acc[key] = [];
    acc[key].push(s);
    return acc;
  }, {});

  return (
    <>
      {/* KPI Summary Cards */}
      <div className="sr-kpis">
        <div className="sr-kpi">
          <div className="sr-kpi-top">
            <span className="sr-kpi-label">Total Capacity</span>
            <span className="sr-kpi-icon">
              <FaLayerGroup size={15} />
            </span>
          </div>
          <div className="sr-kpi-value">{summary.total}</div>
          <div className="sr-kpi-meta">
            Across {rooms.length} {rooms.length === 1 ? "room" : "rooms"}
          </div>
        </div>

        <div className="sr-kpi sr-kpi--available">
          <div className="sr-kpi-top">
            <span className="sr-kpi-label">Available</span>
            <span className="sr-kpi-icon">
              <FaCheckCircle size={15} />
            </span>
          </div>
          <div className="sr-kpi-value">{summary.available}</div>
          <div className="sr-kpi-meta">Ready for booking</div>
        </div>

        <div className="sr-kpi sr-kpi--occupied">
          <div className="sr-kpi-top">
            <span className="sr-kpi-label">Occupied</span>
            <span className="sr-kpi-icon">
              <FaUserCheck size={15} />
            </span>
          </div>
          <div className="sr-kpi-value">{summary.occupied}</div>
          <div className="sr-kpi-meta">{occupancyPct}% occupancy rate</div>
          <div className="sr-progress">
            <div
              className="sr-progress-bar"
              style={{ width: `${occupancyPct}%` }}
            />
          </div>
        </div>

        <div className="sr-kpi sr-kpi--maint">
          <div className="sr-kpi-top">
            <span className="sr-kpi-label">Maintenance</span>
            <span className="sr-kpi-icon">
              <FaTools size={14} />
            </span>
          </div>
          <div className="sr-kpi-value">{summary.inactive}</div>
          <div className="sr-kpi-meta">Temporarily unavailable</div>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="sr-panel">
        <div className="sr-controls">
          <div className="sr-tabs" role="tablist" aria-label="Filter by room">
            <button
              type="button"
              className={`sr-tab ${roomFilter === "All" ? "active" : ""}`}
              onClick={() => setRoomFilter("All")}
            >
              All Rooms
            </button>
            {rooms.map((r) => (
              <button
                key={r}
                type="button"
                className={`sr-tab ${roomFilter === r ? "active" : ""}`}
                onClick={() => setRoomFilter(r)}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="sr-controls-right">
            <div className="sr-select-wrap">
              <FaClock size={13} />
              <select
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                aria-label="Filter by shift"
              >
                <option value="All">All Shifts</option>
                {shiftOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="btn sm"
              onClick={() => setShowAdd((s) => !s)}
            >
              {showAdd ? (
                <>
                  <FaTimes size={12} /> Close
                </>
              ) : (
                <>
                  <FaPlus size={12} /> Add Seats
                </>
              )}
            </button>
          </div>
        </div>

        {/* Add Seat Modal */}
        <AdminModal
          open={showAdd}
          onClose={() => setShowAdd(false)}
          title="Add Seats"
          subtitle="Create a single seat or a numbered bulk range"
          maxWidth={620}
        >
          <form onSubmit={handleAddSeat}>
            <div className="sr-add-head" style={{ marginBottom: 14 }}>
              <div className="sr-tabs">
                <button
                  type="button"
                  className={`sr-tab ${addMode === "single" ? "active" : ""}`}
                  onClick={() => setAddMode("single")}
                >
                  Single Seat
                </button>
                <button
                  type="button"
                  className={`sr-tab ${addMode === "bulk" ? "active" : ""}`}
                  onClick={() => setAddMode("bulk")}
                >
                  Bulk Range
                </button>
              </div>

              {addMode === "bulk" && bulkCount > 0 && (
                <span className="sr-preview">
                  Preview: {prefix.toUpperCase()}
                  {String(startNo).padStart(2, "0")} – {prefix.toUpperCase()}
                  {String(endNo).padStart(2, "0")} ({bulkCount} seats)
                </span>
              )}
            </div>

            <div className="d-form-grid">
              {addMode === "single" ? (
                <div className="d-field">
                  <label>Seat Number</label>
                  <input
                    className="d-input"
                    placeholder="e.g. S-13 or P-09"
                    value={seatNumber}
                    onChange={(e) => setSeatNumber(e.target.value)}
                    required
                  />
                </div>
              ) : (
                <>
                  <div className="d-field">
                    <label>Prefix</label>
                    <input
                      className="d-input"
                      placeholder="S-"
                      value={prefix}
                      onChange={(e) => setPrefix(e.target.value)}
                      required
                    />
                  </div>
                  <div className="d-field">
                    <label>Start Number</label>
                    <input
                      type="number"
                      min={1}
                      className="d-input"
                      value={startNo}
                      onChange={(e) => setStartNo(e.target.value)}
                      required
                    />
                  </div>
                  <div className="d-field">
                    <label>End Number</label>
                    <input
                      type="number"
                      min={1}
                      className="d-input"
                      value={endNo}
                      onChange={(e) => setEndNo(e.target.value)}
                      required
                    />
                  </div>
                </>
              )}

              <div className="d-field">
                <label>Room Name</label>
                <input
                  className="d-input"
                  list="seat-room-options"
                  placeholder="Select or type room name"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  required
                />
                <datalist id="seat-room-options">
                  {rooms.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </div>

              <div className="d-field">
                <label>Seat Tier</label>
                <select
                  className="d-select"
                  value={seatType}
                  onChange={(e) =>
                    setSeatType(
                      e.target.value === "Premium" ? "Premium" : "Regular"
                    )
                  }
                >
                  <option value="Regular">Regular</option>
                  <option value="Premium">Premium</option>
                </select>
              </div>
              <div className="d-field" style={{ gridColumn: "1 / -1" }}>
                <label>Seat Features (comma-separated, optional)</label>
                <input
                  className="d-input"
                  placeholder="e.g. Individual Wooden Cubicle, Personal Charging Point, AC Hall"
                  value={seatFeatures}
                  onChange={(e) => setSeatFeatures(e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 18,
                paddingTop: 14,
                borderTop: "1px solid #efe4d7",
              }}
            >
              <button
                type="button"
                className="btn sm ghost"
                onClick={() => setShowAdd(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn sm">
                <FaPlus size={11} />
                {addMode === "bulk" ? "Create Seats" : "Create Seat"}
              </button>
            </div>
          </form>
        </AdminModal>

        <div className="sr-legend">
          <span className="sr-legend-item">
            <span className="sr-dot sr-dot--available" /> Available
          </span>
          <span className="sr-legend-item">
            <span className="sr-dot sr-dot--occupied" /> Occupied
          </span>
          <span className="sr-legend-item">
            <span className="sr-dot sr-dot--maint" /> Maintenance
          </span>
          <span className="sr-legend-item">
            <FaCrown size={12} color="#c6922c" /> Premium Seat
          </span>
        </div>
      </div>

      {/* Selected Seat Modal */}
      <AdminModal
        open={Boolean(selectedSeat)}
        onClose={() => setSelectedSeat(null)}
        title={selectedSeat ? `Seat ${selectedSeat.seatNumber}` : "Seat Details"}
        subtitle={selectedSeat ? `Room: ${selectedSeat.room}` : undefined}
        maxWidth={560}
      >
        {selectedSeat && (
          <div style={{ display: "grid", gap: 16 }}>
            {/* Status Badges */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span
                className={`sr-pill ${
                  !selectedSeat.isActive
                    ? "sr-pill--maint"
                    : selectedSeat.occupied
                      ? "sr-pill--occupied"
                      : "sr-pill--available"
                }`}
              >
                {!selectedSeat.isActive
                  ? "Maintenance"
                  : selectedSeat.occupied
                    ? "Occupied"
                    : "Available"}
              </span>
              <span
                className={`sr-pill ${selectedSeat.type === "Premium" ? "sr-pill--premium" : ""}`}
                style={
                  selectedSeat.type !== "Premium"
                    ? { background: "#f3ece1", color: "#5c4a3d", border: "1px solid #e2d5c3" }
                    : undefined
                }
              >
                {selectedSeat.type === "Premium" && <FaCrown size={10} />}
                {selectedSeat.type}
              </span>
            </div>

            {/* Features Editor */}
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 10,
                background: "#faf7f2",
                border: "1px solid #eadfcd",
                display: "grid",
                gap: 8,
              }}
            >
              <label
                style={{
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  color: "#5a0b0d",
                }}
              >
                Seat Features
              </label>
              <input
                className="stg-input"
                placeholder="e.g. Individual Cubicle, Charging Point, AC Hall"
                value={editFeatures}
                onChange={(e) => setEditFeatures(e.target.value)}
              />
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <span style={{ fontSize: "0.74rem", color: "#7c6252" }}>
                  Comma-separated list
                </span>
                <button
                  type="button"
                  className="btn sm"
                  disabled={savingFeatures}
                  onClick={handleSaveFeatures}
                >
                  {savingFeatures ? "Saving..." : "Save Features"}
                </button>
              </div>
            </div>

            {/* Active Bookings */}
            <div style={{ display: "grid", gap: 8 }}>
              <span
                style={{
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  color: "#5a0b0d",
                }}
              >
                Assigned Member
              </span>
              {selectedSeat.bookings && selectedSeat.bookings.length > 0 ? (
                selectedSeat.bookings.map((b) => {
                  const wa = b.customerPhone
                    ? formatWhatsAppUrl(
                        b.customerPhone,
                        `Hi ${b.customerName}, reminder from Apna Abhyas Indore regarding Seat ${selectedSeat.seatNumber} (${b.shift}).${b.endDate ? ` Validity: ${b.endDate}.` : ""}`
                      )
                    : "";
                  return (
                    <div
                      key={b._id}
                      style={{
                        display: "grid",
                        gap: 6,
                        padding: "10px 12px",
                        borderRadius: 9,
                        background: "#ffffff",
                        border: "1px solid #eadfcd",
                        fontSize: "0.84rem",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span>
                          <FaUser size={11} style={{ marginRight: 5, color: "#5a0b0d" }} />
                          <strong>{b.customerName}</strong>
                        </span>
                        {wa && (
                          <a
                            href={wa}
                            target="_blank"
                            rel="noreferrer"
                            className="btn sm ghost"
                            style={{ padding: "4px 10px", fontSize: "0.76rem" }}
                          >
                            WhatsApp
                          </a>
                        )}
                      </div>
                      <span style={{ color: "#6b5344", fontSize: "0.8rem" }}>
                        {b.customerEmail}
                      </span>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", fontSize: "0.8rem", color: "#3d2c22" }}>
                        <span><strong>Plan:</strong> {b.planName}</span>
                        <span><strong>Shift:</strong> {b.shift}</span>
                        <span><strong>Valid:</strong> {b.startDate} → {b.endDate || "Active"}</span>
                        <span><strong>Fee:</strong> {b.paymentStatus || "pending"}</span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 9,
                    background: "#faf7f2",
                    border: "1px dashed #d9cbb8",
                    fontSize: "0.84rem",
                    color: "#7c6252",
                  }}
                >
                  No active member assigned to this seat.
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 10,
                paddingTop: 14,
                borderTop: "1px solid #efe4d7",
              }}
            >
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn sm ghost"
                  onClick={() => handleToggleActive(selectedSeat)}
                >
                  <FaTools size={12} />
                  {selectedSeat.isActive ? "Mark Maintenance" : "Restore Seat"}
                </button>
                <button
                  type="button"
                  className="btn sm danger"
                  onClick={() => handleDeleteSeat(selectedSeat)}
                >
                  <FaTrash size={12} /> Delete
                </button>
              </div>
              <button
                type="button"
                className="btn sm ghost"
                onClick={() => setSelectedSeat(null)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </AdminModal>

      {/* Room Floorplans */}
      {loading ? (
        <div className="sr-panel">
          <p className="d-empty">Loading room layouts...</p>
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="sr-panel">
          <p className="d-empty">
            No seats found. Click &ldquo;Add Seats&rdquo; to set up a room.
          </p>
        </div>
      ) : (
        Object.entries(grouped).map(([room, roomSeats]) => {
          const activeCount = roomSeats.filter((s) => s.isActive).length;
          const roomOccupied = roomSeats.filter(
            (s) => s.isActive && s.occupied
          ).length;
          const roomFree = roomSeats.filter(
            (s) => s.isActive && !s.occupied
          ).length;
          const roomPct =
            activeCount > 0 ? Math.round((roomOccupied / activeCount) * 100) : 0;

          return (
            <section key={room} className="sr-room">
              <div className="sr-room-head">
                <h2 className="sr-room-title">{room}</h2>

                <div className="sr-room-stats">
                  <span className="sr-pill sr-pill--available">
                    {roomFree} Available
                  </span>
                  <span className="sr-pill sr-pill--occupied">
                    {roomOccupied} Occupied
                  </span>
                  <div className="sr-room-stats-bar" title={`${roomPct}% full`}>
                    <div
                      className="sr-progress-bar"
                      style={{ width: `${roomPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="sr-floor">
                <div className="sr-front-row">
                  <span className="sr-door">
                    <FaDoorOpen size={14} /> ENTRY DOOR
                  </span>
                  <span className="sr-desk-bar">
                    Librarian / Reception Desk
                  </span>
                </div>

                <div className="sr-grid">
                  {roomSeats.map((seat) => {
                    const isMaint = !seat.isActive;
                    const isOcc = seat.isActive && seat.occupied;
                    const statusClass = isMaint
                      ? "sr-seat--maint"
                      : isOcc
                        ? "sr-seat--occupied"
                        : "sr-seat--available";

                    return (
                      <button
                        key={seat._id}
                        type="button"
                        onClick={() => {
                        setSelectedSeat(seat);
                        setEditFeatures((seat.features || []).join(", "));
                      }}
                        className={`sr-seat ${statusClass} ${
                          selectedSeat?._id === seat._id ? "selected" : ""
                        }`}
                        title={
                          isOcc
                            ? `${seat.seatNumber} — ${seat.booking?.customerName} (${seat.booking?.shift})`
                            : `${seat.seatNumber} — ${
                                isMaint ? "Maintenance" : "Available"
                              }`
                        }
                      >
                        {seat.type === "Premium" && (
                          <span className="sr-seat-crown" title="Premium seat">
                            <FaCrown size={11} />
                          </span>
                        )}
                        <span className="sr-seat-icon">
                          <FaChair size={16} />
                        </span>
                        <span className="sr-seat-code">{seat.seatNumber}</span>
                        <span className="sr-seat-sub">
                          {isMaint
                            ? "Maintenance"
                            : isOcc
                              ? seat.bookings && seat.bookings.length > 1
                                ? seat.bookings
                                    .map((b) => getShiftBadge(b.shift))
                                    .join(" • ")
                                : seat.booking?.customerName.split(" ")[0]
                              : "Available"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })
      )}
    </>
  );
}
