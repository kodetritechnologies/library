"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FaPlus, FaReceipt } from "react-icons/fa";
import { Badge, Card, Table } from "@/components/ui";
import AdminModal from "@/components/admin/AdminModal";
import SeatAsyncSelect from "@/components/admin/SeatAsyncSelect";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";

interface PlanOption {
  _id: string;
  name: string;
  price: number;
  duration: string;
}

interface BookingRow {
  _id: string;
  planName: string;
  planPrice: number;
  amountPaid?: number;
  discount?: number;
  seatNumber?: string;
  shift: string;
  startDate: string;
  endDate?: string;
  paymentStatus?: string;
  status: string;
  createdAt: string;
}

interface SeatOption {
  _id: string;
  seatNumber: string;
  room: string;
  type: string;
  isActive: boolean;
  occupied: boolean;
}

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailResponse {
  error?: { description?: string };
}

interface RazorpayInstance {
  on: (event: string, handler: (res: RazorpayFailResponse) => void) => void;
  open: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function DashboardBookingsPage() {
  const [rows, setRows] = useState<BookingRow[]>([]);
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [allSeats, setAllSeats] = useState<SeatOption[]>([]);
  const [visibleSeatCount, setVisibleSeatCount] = useState(24);
  const [seatMapLoading, setSeatMapLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [paying, setPaying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [couponApplying, setCouponApplying] = useState(false);

  const [shiftOptions, setShiftOptions] = useState<string[]>([]);
  const [form, setForm] = useState({
    planId: "",
    seatNumber: "",
    shift: "",
    startDate: new Date().toISOString().slice(0, 10),
    customerPhone: "",
    notes: "",
  });

  // Lazy load shifts only when modal opens
  useEffect(() => {
    if (!showModal || shiftOptions.length > 0) return;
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
          setForm((prev) =>
            labels.includes(prev.shift) ? prev : { ...prev, shift: labels[0] }
          );
        }
      })
      .catch(() => {});
  }, [showModal, shiftOptions.length]);

  const loadBookings = useCallback(
    async (p = page, q = search) => {
      try {
        const res = await fetch(
          `/api/bookings?page=${p}&count=10&search=${encodeURIComponent(q)}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        setRows(json?.data?.data || []);
        setTotalPages(json?.data?.totalPages || 1);
        setTotalData(json?.data?.totalData || 0);
      } finally {
        setLoading(false);
      }
    },
    [page, search]
  );

  useEffect(() => {
    let active = true;
    fetch(
      `/api/bookings?page=${page}&count=10&search=${encodeURIComponent(search)}`,
      { cache: "no-store" }
    )
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        setRows(json?.data?.data || []);
        setTotalPages(json?.data?.totalPages || 1);
        setTotalData(json?.data?.totalData || 0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search]);

  // Lazy load plans when modal opens (or if URL has prefill params)
  useEffect(() => {
    const sp =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const requestedPlan = sp?.get("plan");
    const requestedSeat = sp?.get("seat");
    const requestedShift = sp?.get("shift");
    const requestedDate = sp?.get("date");

    if (!showModal && !requestedPlan && !requestedSeat) return;
    if (plans.length > 0) return;

    let active = true;
    fetch("/api/plans?active=true&count=20", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (!active) return;
        const list: PlanOption[] = j?.data?.data || [];
        setPlans(list);
        if (list.length > 0) {
          const matched = requestedPlan
            ? list.find(
                (p) => p.name.toLowerCase() === requestedPlan.toLowerCase()
              )
            : null;
          setForm((prev) => ({
            ...prev,
            planId: prev.planId || (matched || list[0])._id,
            ...(requestedSeat && !prev.seatNumber
              ? { seatNumber: requestedSeat.toUpperCase() }
              : {}),
            ...(requestedShift && !prev.shift ? { shift: requestedShift } : {}),
            ...(requestedDate ? { startDate: requestedDate } : {}),
          }));
        }
        if (requestedPlan || requestedSeat) {
          setShowModal(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showModal, plans.length]);

  const refreshSeats = useCallback((shift: string) => {
    setSeatMapLoading(true);
    fetch(`/api/seats?shift=${encodeURIComponent(shift)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const all: SeatOption[] = j?.data?.seats || [];
        setAllSeats(all);
        setVisibleSeatCount(24);
      })
      .catch(() => {})
      .finally(() => setSeatMapLoading(false));
  }, []);

  useEffect(() => {
    if (!showModal) return;
    let active = true;
    fetch(`/api/seats?shift=${encodeURIComponent(form.shift)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (!active) return;
        const all: SeatOption[] = j?.data?.seats || [];
        setAllSeats(all);
        setVisibleSeatCount(24);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showModal, form.shift]);

  const startRazorpayCheckout = async (payload: Record<string, unknown>) => {
    setPaying(true);
    try {
      const orderRes = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok || !orderData.success) {
        notifyError(orderData.error || "Failed to initiate payment.");
        setPaying(false);
        return;
      }

      // Demo fallback when Razorpay keys are not set in non-production
      if (orderData.isDemo) {
        const verifyRes = await fetch("/api/payment/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            isDemo: true,
            dbBookingId: orderData.dbBookingId,
            razorpay_order_id: orderData.orderId,
          }),
        });
        const verifyData = await verifyRes.json();
        if (verifyRes.ok && verifyData.success) {
          notifySuccess(verifyData.message || "Seat confirmed!");
          setShowModal(false);
          setCouponCode("");
          setAppliedDiscount(0);
          loadBookings(1, search);
          setPage(1);
          refreshSeats(form.shift);
        } else {
          notifyError(verifyData.error || "Demo payment verification failed.");
        }
        setPaying(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        notifyError("Could not load Razorpay checkout.");
        setPaying(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Apna Abhyas Indore",
        description: "Library Seat Membership Payment",
        order_id: orderData.orderId,
        prefill: {
          contact: form.customerPhone || undefined,
        },
        theme: { color: "#5a0b0d" },
        modal: {
          ondismiss: () => setPaying(false),
        },
        handler: async (response: RazorpayResponse) => {
          try {
            const verifyRes = await fetch("/api/payment/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                dbBookingId: orderData.dbBookingId,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.success) {
              notifySuccess(verifyData.message || "Seat confirmed!");
              setShowModal(false);
              setCouponCode("");
              setAppliedDiscount(0);
              loadBookings(1, search);
              setPage(1);
              refreshSeats(form.shift);
            } else {
              notifyError(verifyData.error || "Payment verification failed.");
            }
          } catch {
            notifyError("Error verifying payment.");
          } finally {
            setPaying(false);
          }
        },
      });

      rzp.on("payment.failed", (resp: RazorpayFailResponse) => {
        const reason = resp.error?.description || "Payment failed or declined.";
        fetch("/api/payment/fail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dbBookingId: orderData.dbBookingId,
            razorpayOrderId: orderData.orderId,
            reason,
          }),
        }).catch(() => {});
        notifyError(reason);
        setPaying(false);
      });

      rzp.open();
    } catch {
      notifyError("Unexpected error starting checkout.");
      setPaying(false);
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        notifySuccess("Booking request submitted!");
        setForm((prev) => ({ ...prev, notes: "" }));
        setShowModal(false);
        loadBookings(1, search);
        setPage(1);
      } else {
        notifyError(data.message || "Failed to submit booking.");
      }
    } catch {
      notifyError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled" }),
    });
    if (res.ok) {
      notifySuccess("Booking cancelled.");
      loadBookings(page, search);
      refreshSeats(form.shift);
    } else {
      notifyError("Failed to cancel booking.");
    }
  };

  const selectedPlan = plans.find((p) => p._id === form.planId);
  const payablePreview = Math.max(0, (selectedPlan?.price || 0) - appliedDiscount);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim() || !selectedPlan) return;
    setCouponApplying(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode, price: selectedPlan.price }),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setAppliedDiscount(Number(data.discount) || 0);
        notifySuccess(data.message || "Coupon applied!");
      } else {
        setAppliedDiscount(0);
        notifyError(data.message || "Invalid coupon.");
      }
    } catch {
      notifyError("Failed to apply coupon.");
    } finally {
      setCouponApplying(false);
    }
  };

  return (
    <>
      <Card title={`Bookings (${totalData})`}>
        <div className="d-toolbar">
          <input
            type="search"
            className="d-input"
            style={{ maxWidth: 300 }}
            placeholder="Search plan or shift..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <button
            type="button"
            className="btn sm"
            onClick={() => setShowModal(true)}
            style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
          >
            <FaPlus size={11} /> Book Seat
          </button>
        </div>

        {loading ? (
          <p className="d-empty">Loading bookings...</p>
        ) : (
          <Table
            rows={rows}
            empty="No bookings yet."
            cols={[
              { h: "Plan", r: (x) => <strong>{x.planName}</strong> },
              {
                h: "Seat",
                r: (x) => (
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 8px",
                      borderRadius: 6,
                      background: "#f5ebd9",
                      color: "#5a0b0d",
                      border: "1px solid #e2cca2",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {x.seatNumber || "Auto"}
                  </span>
                ),
              },
              {
                h: "Price",
                r: (x) => (
                  <strong style={{ whiteSpace: "nowrap" }}>
                    ₹{Number(x.planPrice || 0).toLocaleString("en-IN")}
                  </strong>
                ),
              },
              {
                h: "Shift",
                r: (x) => (
                  <span style={{ fontSize: "0.84rem", color: "#5a4436" }}>
                    {x.shift}
                  </span>
                ),
              },
              {
                h: "Valid Till",
                r: (x) => (
                  <span style={{ fontSize: "0.84rem", color: "#6b5344", whiteSpace: "nowrap" }}>
                    {x.endDate || x.startDate}
                  </span>
                ),
              },
              { h: "Payment", r: (x) => <Badge text={x.paymentStatus || "pending"} /> },
              { h: "Status", r: (x) => <Badge text={x.status} /> },
              {
                h: "Action",
                r: (x) => (
                  <div className="d-actions" style={{ flexWrap: "nowrap", gap: 6 }}>
                    {x.paymentStatus === "paid" && (
                      <Link
                        href={`/dashboard/receipt/${x._id}`}
                        className="btn sm ghost"
                        style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                      >
                        <FaReceipt size={11} /> Receipt
                      </Link>
                    )}
                    {x.status !== "cancelled" && x.paymentStatus !== "paid" && (
                      <button
                        type="button"
                        className="btn sm gold"
                        disabled={paying}
                        onClick={() => startRazorpayCheckout({ bookingId: x._id })}
                      >
                        Pay Now
                      </button>
                    )}
                    {x.status === "new" && (
                      <button
                        type="button"
                        className="btn sm danger"
                        onClick={() => handleCancel(x._id)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}

        <div className="d-pagination">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="d-actions">
            <button
              type="button"
              className="btn sm ghost"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn sm ghost"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </Card>

      {/* Book Seat Modal */}
      <AdminModal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Book a Seat"
        maxWidth={780}
      >
        <form onSubmit={handleBook}>
          <div className="d-form-grid">
            <div className="stg-field">
              <label className="stg-label">Membership Plan</label>
              <select
                className="stg-select"
                value={form.planId}
                onChange={(e) => setForm({ ...form, planId: e.target.value })}
                required
              >
                {plans.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} — ₹{p.price} ({p.duration})
                  </option>
                ))}
              </select>
            </div>

            <div className="stg-field">
              <label className="stg-label">Shift</label>
              <select
                className="stg-select"
                value={form.shift}
                onChange={(e) => setForm({ ...form, shift: e.target.value })}
              >
                {shiftOptions.map((shift) => (
                  <option key={shift} value={shift}>
                    {shift}
                  </option>
                ))}
              </select>
            </div>

            <div className="stg-field">
              <label className="stg-label">Seat</label>
              <SeatAsyncSelect
                value={form.seatNumber}
                onChange={(seatNumber) => setForm({ ...form, seatNumber })}
                placeholder="Any available seat"
              />
            </div>

            <div className="stg-field">
              <label className="stg-label">Start Date</label>
              <input
                type="date"
                className="stg-input"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                required
              />
            </div>

            <div className="stg-field">
              <label className="stg-label">Phone Number</label>
              <input
                type="tel"
                className="stg-input"
                placeholder="10-digit mobile"
                value={form.customerPhone}
                onChange={(e) =>
                  setForm({ ...form, customerPhone: e.target.value })
                }
              />
            </div>

            <div className="stg-field">
              <label className="stg-label">Notes (Optional)</label>
              <input
                type="text"
                className="stg-input"
                placeholder="Any preference"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>

          {seatMapLoading ? (
            <p className="d-empty" style={{ margin: "12px 0" }}>Loading seats...</p>
          ) : allSeats.length > 0 && (
            <div
              style={{
                margin: "12px 0 16px",
                padding: 12,
                borderRadius: 10,
                background: "#faf7f2",
                border: "1px solid #eadfcd",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 10,
                }}
              >
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#5a0b0d", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Seat Map ({Math.min(visibleSeatCount, allSeats.length)} / {allSeats.length})
                </span>
                <div style={{ display: "flex", gap: 10, fontSize: "0.72rem", color: "#6b5344" }}>
                  <span><strong style={{ color: "#15803d" }}>●</strong> Free</span>
                  <span><strong style={{ color: "#b91c1c" }}>●</strong> Booked</span>
                  <span><strong style={{ color: "#b45309" }}>●</strong> Selected</span>
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                {allSeats.slice(0, visibleSeatCount).map((s) => {
                  const disabled = !s.isActive || s.occupied;
                  const selected = form.seatNumber === s.seatNumber;
                  return (
                    <button
                      key={s._id}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          seatNumber: selected ? "" : s.seatNumber,
                        }))
                      }
                      style={{
                        minWidth: 58,
                        padding: "6px 8px",
                        borderRadius: 7,
                        border: selected
                          ? "2px solid #5a0b0d"
                          : "1px solid #d6c8b4",
                        background: !s.isActive
                          ? "#e5e7eb"
                          : s.occupied
                            ? "#fee2e2"
                            : selected
                              ? "#fef3c7"
                              : "#dcfce7",
                        color: !s.isActive
                          ? "#6b7280"
                          : s.occupied
                            ? "#991b1b"
                            : "#166534",
                        fontSize: "0.76rem",
                        fontWeight: 700,
                        cursor: disabled ? "not-allowed" : "pointer",
                      }}
                      title={`${s.seatNumber} · ${s.room} · ${s.type}`}
                    >
                      {s.seatNumber}
                    </button>
                  );
                })}
              </div>
              {visibleSeatCount < allSeats.length && (
                <div style={{ marginTop: 10, textAlign: "center" }}>
                  <button
                    type="button"
                    className="btn sm ghost"
                    onClick={() => setVisibleSeatCount((c) => c + 24)}
                  >
                    Load more seats ({allSeats.length - visibleSeatCount} left)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Coupon Row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
              padding: "10px 12px",
              borderRadius: 9,
              background: "#faf7f2",
              border: "1px solid #eadfcd",
            }}
          >
            <div style={{ display: "flex", gap: 8, alignItems: "center", flex: "1 1 240px" }}>
              <input
                type="text"
                className="stg-input"
                style={{ maxWidth: 200 }}
                placeholder="Coupon code"
                value={couponCode}
                onChange={(e) => {
                  setCouponCode(e.target.value.toUpperCase());
                  setAppliedDiscount(0);
                }}
              />
              <button
                type="button"
                className="btn sm ghost"
                disabled={couponApplying || !couponCode.trim()}
                onClick={handleApplyCoupon}
              >
                {couponApplying ? "..." : "Apply"}
              </button>
            </div>

            {selectedPlan && (
              <div style={{ fontSize: "0.86rem", color: "#3d2c22", whiteSpace: "nowrap" }}>
                {appliedDiscount > 0 && (
                  <span style={{ color: "#15803d", marginRight: 10, fontWeight: 600 }}>
                    -₹{appliedDiscount}
                  </span>
                )}
                Total:{" "}
                <strong style={{ color: "#5a0b0d", fontSize: "1rem" }}>
                  ₹{payablePreview.toLocaleString("en-IN")}
                </strong>
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              flexWrap: "wrap",
              gap: 10,
              marginTop: 18,
              paddingTop: 14,
              borderTop: "1px solid #efe4d7",
            }}
          >
            <button
              type="button"
              className="btn sm ghost"
              onClick={() => setShowModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn sm ghost"
              disabled={paying || submitting}
            >
              {submitting ? "Submitting..." : "Request Only"}
            </button>
            <button
              type="button"
              className="btn sm"
              disabled={paying || submitting || !form.planId}
              onClick={() =>
                startRazorpayCheckout({
                  ...form,
                  couponCode: appliedDiscount > 0 ? couponCode : undefined,
                })
              }
            >
              {paying
                ? "Processing..."
                : `Pay & Confirm${selectedPlan ? ` (₹${payablePreview.toLocaleString("en-IN")})` : ""}`}
            </button>
          </div>
        </form>
      </AdminModal>
    </>
  );
}
