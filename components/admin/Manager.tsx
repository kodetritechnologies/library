"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FaStar, FaDownload, FaWhatsapp, FaEdit, FaTrash, FaCheck, FaTimes, FaEye, FaEyeSlash, FaCloudUploadAlt, FaExclamationCircle, FaCrown, FaTags, FaKey, FaRedoAlt, FaMagic } from "react-icons/fa";
import { Badge, Card, Table } from "@/components/ui";
import LibraryDeskQrCard from "./LibraryDeskQrCard";
import SeatAsyncSelect from "./SeatAsyncSelect";
import CustomerEmailSelect from "./CustomerEmailSelect";
import AdminModal from "./AdminModal";
import type { AdminSectionKind } from "@/lib/admin-nav";
import { confirmDelete } from "@/lib/helpers/confirm";
import { notifyError, notifySuccess } from "@/lib/helpers/toast";
import {
  validateAttendanceItem,
  validateBookingItem,
  validateCouponItem,
  validateExpenseItem,
  validateFacilityItem,
  validateGalleryItem,
  validateLockerItem,
  validateNoticeItem,
  validatePaymentItem,
  validatePlanItem,
  validateReviewItem,
  validateShiftItem,
  type ValidationErrors,
} from "@/lib/settings-validation";
import { getLucideIcon } from "@/lib/icons";
import {
  SHIFT_OPTIONS,
  formatWhatsAppUrl,
  getDaysRemaining,
  getTodayIso,
} from "@/lib/booking-utils";

interface ManagerProps {
  kind: AdminSectionKind;
  name: string;
}

const API_MAP: Record<AdminSectionKind, string> = {
  seats: "/api/seats",
  plans: "/api/plans",
  facilities: "/api/facilities",
  categories: "/api/categories",
  gallery: "/api/gallery",
  reviews: "/api/testimonials",
  bookings: "/api/bookings",
  payments: "/api/payments",
  expenses: "/api/expenses",
  attendance: "/api/attendance",
  lockers: "/api/lockers",
  shifts: "/api/shifts",
  notices: "/api/notices",
  coupons: "/api/coupons",
  enquiries: "/api/contact",
  customers: "/api/customers",
  settings: "/api/settings",
  "social-links": "/api/settings",
  "whatsapp-settings": "/api/admin/whatsapp-settings",
  "smtp-settings": "/api/admin/smtp-settings",
  "payment-settings": "/api/admin/payment-settings",
  "staff-settings": "/api/admin/staff",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

export default function Manager({ kind, name }: ManagerProps) {
  const endpoint = API_MAP[kind];
  const [rows, setRows] = useState<Row[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [search, setSearch] = useState("");
  const [expiryFilter, setExpiryFilter] = useState("");
  const [reviewStatusFilter, setReviewStatusFilter] = useState("");
  const [reviewRatingFilter, setReviewRatingFilter] = useState("");
  const [expenseFromDate, setExpenseFromDate] = useState("");
  const [expenseToDate, setExpenseToDate] = useState("");
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState("");
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const [paymentLibraryInfo, setPaymentLibraryInfo] = useState<{
    libraryName: string;
    address: string;
    phone: string;
    email: string;
  }>({
    libraryName: "Apna Abhyas Indore",
    address: "Bhawarkua, Indore (M.P.)",
    phone: "+91 731 123 4567",
    email: "info@apnaabhyasindore.com",
  });
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = useState<ValidationErrors>({});
  const [formTouched, setFormTouched] = useState<Record<string, boolean>>({});
  const fieldErr = (k: string) => (formTouched[k] && formErrors[k] ? formErrors[k] : "");
  const setAndTouch = (k: string, v: string) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setFormTouched((p) => ({ ...p, [k]: true }));
  };
  const touchField = (k: string) => {
    setFormTouched((p) => ({ ...p, [k]: true }));
  };
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [viewReview, setViewReview] = useState<Row | null>(null);
  const [viewEnquiry, setViewEnquiry] = useState<Row | null>(null);
  const [planOptions, setPlanOptions] = useState<Row[]>([]);
  const [shiftOptions, setShiftOptions] = useState<string[]>([...SHIFT_OPTIONS]);
  const [expenseCategoryOptions, setExpenseCategoryOptions] = useState<string[]>([]);

  const queryString = (p: number, q: string) => {
    const params = new URLSearchParams({
      page: String(p),
      count: "10",
      search: q,
    });
    if (kind === "bookings" && expiryFilter) {
      params.set("expiry", expiryFilter);
    }
    if (kind === "reviews") {
      if (reviewStatusFilter) params.set("status", reviewStatusFilter);
      if (reviewRatingFilter) params.set("rating", reviewRatingFilter);
    }
    if (kind === "expenses") {
      if (expenseFromDate) params.set("from", expenseFromDate);
      if (expenseToDate) params.set("to", expenseToDate);
      if (expenseCategoryFilter) params.set("category", expenseCategoryFilter);
    }
    return params.toString();
  };

  const fetchList = useCallback(
    async (p = page, q = search) => {
      try {
        const res = await fetch(`${endpoint}?${queryString(p, q)}`);
        const json = await res.json();
        setRows(json?.data?.data || []);
        setTotalPages(json?.data?.totalPages || 1);
        setTotalData(json?.data?.totalData || 0);
        if (kind === "payments" && json?.data?.library) {
          setPaymentLibraryInfo(json.data.library);
        }
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [endpoint, page, search, expiryFilter, reviewStatusFilter, reviewRatingFilter, expenseFromDate, expenseToDate, expenseCategoryFilter, kind]
  );

  useEffect(() => {
    let active = true;
    fetch(`${endpoint}?${queryString(page, search)}`)
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        setRows(json?.data?.data || []);
        setTotalPages(json?.data?.totalPages || 1);
        setTotalData(json?.data?.totalData || 0);
        if (kind === "payments" && json?.data?.library) {
          setPaymentLibraryInfo(json.data.library);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, page, search, expiryFilter, expenseFromDate, expenseToDate, expenseCategoryFilter, kind]);

  const loadExpenseCategories = useCallback(() => {
    if (kind !== "expenses") return;
    fetch("/api/categories?type=expense&active=true", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const list: Row[] = j?.data || [];
        setExpenseCategoryOptions(
          list.map((c) => String(c.name || "").trim()).filter(Boolean)
        );
      })
      .catch(() => {});
  }, [kind]);

  useEffect(() => {
    if (kind === "bookings" || kind === "payments") {
      fetch("/api/plans?active=true&count=50", { cache: "no-store" })
        .then((r) => r.json())
        .then((j) => setPlanOptions(j?.data?.data || []))
        .catch(() => {});
    }
    if (kind === "bookings" || kind === "enquiries") {
      fetch("/api/shifts?active=true&count=50", { cache: "no-store" })
        .then((r) => r.json())
        .then((j) => {
          const list: Row[] = j?.data?.data || [];
          if (list.length > 0) {
            setShiftOptions(
              list.map((s) => `${s.name} (${s.startTime} - ${s.endTime})`)
            );
          }
        })
        .catch(() => {});
    }
    if (kind === "expenses") {
      loadExpenseCategories();
    }
  }, [kind, loadExpenseCategories]);

  const handlePatch = async (id: string, body: Record<string, unknown>) => {
    const res = await fetch(`${endpoint}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      notifySuccess(data?.message || "Updated successfully!");
      if (data?.data) {
        setRows((prev) =>
          prev.map((r) => (r._id === id ? { ...r, ...data.data } : r))
        );
      } else {
        fetchList(page, search);
      }
    } else {
      notifyError(data?.message || "Update failed");
    }
  };

  useEffect(() => {
    if (!creating) return;
    const hasTouched = Object.values(formTouched).some(Boolean);
    if (!hasTouched) return;
    const t = setTimeout(() => {
      if (kind === "bookings") setFormErrors(validateBookingItem(form));
      else if (kind === "payments") setFormErrors(validatePaymentItem(form));
      else if (kind === "expenses") setFormErrors(validateExpenseItem(form));
      else if (kind === "attendance") setFormErrors(validateAttendanceItem(form));
      else if (kind === "lockers") setFormErrors(validateLockerItem(form));
      else if (kind === "shifts") setFormErrors(validateShiftItem(form));
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, creating, kind]);

  const handleDelete = async (id: string) => {
    const ok = await confirmDelete(kind === "customers" ? "this member" : "this item");
    if (!ok) return;
    const res = await fetch(`${endpoint}/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      notifySuccess(data?.message || "Deleted successfully!");
      fetchList(page, search);
    } else {
      notifyError(data?.message || "Delete failed");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setIsError(false);
    const payload: Record<string, unknown> = { ...form };
    if (kind === "facilities") {
      const facPayload = {
        name: form.name || "",
        description: form.description || "",
        icon: form.icon || "Clock",
      };
      const errs = validateFacilityItem(facPayload);
      setFormTouched({ name: true, description: true });
      setFormErrors(errs);
      if (Object.keys(errs).length > 0) {
        return;
      }
      payload.icon = facPayload.icon;
    }
    if (kind === "gallery") {
      const galPayload = {
        name: form.name || "",
        category: form.category || "Study Space",
        image: form.image || "",
      };
      const errs = validateGalleryItem(galPayload);
      setFormTouched({ name: true, category: true, image: true });
      setFormErrors(errs);
      if (Object.keys(errs).length > 0) {
        return;
      }
      payload.category = galPayload.category;
    }
    if (kind === "notices") {
      const errs = validateNoticeItem({
        title: form.title || "",
        message: form.message || "",
      });
      setFormTouched({ title: true, message: true });
      setFormErrors(errs);
      if (Object.keys(errs).length > 0) {
        return;
      }
    }
    if (kind === "coupons") {
      const cpnPayload = {
        code: (form.code || "").trim().toUpperCase(),
        discountType: form.discountType || "flat",
        discountValue: form.discountValue ?? "",
        minAmount: form.minAmount ?? "",
        maxUses: form.maxUses ?? "",
      };
      const errs = validateCouponItem(cpnPayload);
      setFormTouched({
        code: true,
        discountValue: true,
        minAmount: true,
        maxUses: true,
      });
      setFormErrors(errs);
      if (Object.keys(errs).length > 0) {
        return;
      }
      payload.code = cpnPayload.code;
      payload.discountType = cpnPayload.discountType;
      payload.discountValue = Number(cpnPayload.discountValue);
      payload.minAmount = Number(cpnPayload.minAmount) || 0;
      payload.maxUses = Number(cpnPayload.maxUses) || 0;
    }
    if (kind === "plans") {
      const errs = validatePlanItem({
        name: form.name || "",
        duration: form.duration || "",
        price: form.price ?? "",
      });
      setFormTouched({ name: true, duration: true, price: true });
      setFormErrors(errs);
      if (Object.keys(errs).length > 0) {
        return;
      }
      payload.price = Number(form.price || 0);
      payload.isBestValue = form.isBestValue === "true";
    }
    if (kind === "reviews") {
      const revPayload = {
        name: form.name || "",
        role: form.role || "",
        rating: form.rating === undefined || form.rating === "" ? 5 : Number(form.rating),
        message: form.message || "",
      };
      const errs = validateReviewItem(revPayload);
      setFormTouched({ name: true, role: true, rating: true, message: true });
      setFormErrors(errs);
      if (Object.keys(errs).length > 0) {
        return;
      }
      payload.rating = revPayload.rating;
    }
    if (kind === "bookings") {
      const errs = validateBookingItem(form);
      setFormErrors(errs);
      setFormTouched({
        customerName: true,
        customerEmail: true,
        customerPhone: true,
        planId: true,
        durationDays: true,
        amountPaid: true,
        discount: true,
        securityDeposit: true,
      });
      if (Object.keys(errs).length > 0) return;
      payload.status = form.status || "confirmed";
      payload.durationDays = Number(form.durationDays || 30);
      payload.discount = Number(form.discount || 0);
      payload.securityDeposit = Number(form.securityDeposit || 0);
      payload.amountPaid = Number(form.amountPaid || 0);
      payload.startDate = form.startDate || getTodayIso();
      payload.shift = form.shift || shiftOptions[0];
      payload.paymentMode = form.paymentMode || "Cash";
    }
    if (kind === "payments") {
      const errs = validatePaymentItem(form);
      setFormErrors(errs);
      setFormTouched({ customerName: true, customerEmail: true, customerPhone: true, amount: true });
      if (Object.keys(errs).length > 0) return;
      payload.amount = Number(form.amount || 0);
      payload.discount = Number(form.discount || 0);
      payload.securityDeposit = Number(form.securityDeposit || 0);
      payload.paidAt = form.paidAt || getTodayIso();
      payload.paymentMode = form.paymentMode || "Cash";
      payload.status = form.status || "paid";
    }
    if (kind === "expenses") {
      const errs = validateExpenseItem(form);
      const selectedCategory = String(form.category || expenseCategoryOptions[0] || "").trim();
      if (!selectedCategory) {
        errs.category = "Please add/select an expense category first.";
      }
      setFormErrors(errs);
      setFormTouched({ title: true, amount: true, category: true });
      if (Object.keys(errs).length > 0) return;
      payload.amount = Number(form.amount || 0);
      payload.date = form.date || getTodayIso();
      payload.category = selectedCategory;
      payload.paymentMode = form.paymentMode || "Cash";
    }
    if (kind === "attendance") {
      const errs = validateAttendanceItem(form);
      setFormErrors(errs);
      setFormTouched({ customerEmail: true, customerName: true });
      if (Object.keys(errs).length > 0) return;
    }
    if (kind === "lockers") {
      const errs = validateLockerItem(form);
      setFormErrors(errs);
      setFormTouched({ lockerNumber: true, assignedToEmail: true, depositAmount: true });
      if (Object.keys(errs).length > 0) return;
      payload.depositAmount = Number(form.depositAmount || 0);
    }
    if (kind === "shifts") {
      const errs = validateShiftItem(form);
      setFormErrors(errs);
      setFormTouched({ name: true, startTime: true, endTime: true, priceMultiplier: true });
      if (Object.keys(errs).length > 0) return;
      payload.priceMultiplier = Number(form.priceMultiplier || 1);
    }

    const isEditing = Boolean(editingId && kind === "expenses");
    const res = await fetch(isEditing ? `${endpoint}/${editingId}` : endpoint, {
      method: isEditing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setForm({});
      setFormErrors({});
      setFormTouched({});
      setEditingId(null);
      setCreating(false);
      setMsg("");
      notifySuccess(data.message || (isEditing ? "Updated successfully!" : "Created successfully!"));
      if (isEditing) {
        fetchList(page, search);
      } else {
        fetchList(1, search);
        setPage(1);
      }
    } else {
      setIsError(true);
      setMsg("");
      notifyError(data.message || (isEditing ? "Update failed" : "Creation failed"));
    }
  };

  const handleDownloadReceiptPdf = async (row: Row) => {
    setDownloadingReceiptId(row._id);
    try {
      const { downloadFeeReceiptPdf } = await import("@/lib/helpers/receipt-pdf");
      await downloadFeeReceiptPdf(
        {
          receiptNumber: String(row.receiptNumber || ""),
          customerName: String(row.customerName || ""),
          customerEmail: row.customerEmail ? String(row.customerEmail) : undefined,
          customerPhone: row.customerPhone ? String(row.customerPhone) : undefined,
          planName: row.planName ? String(row.planName) : undefined,
          seatNumber: row.seatNumber ? String(row.seatNumber) : undefined,
          amount: Number(row.amount || 0),
          discount: Number(row.discount || 0),
          securityDeposit: Number(row.securityDeposit || 0),
          paymentMode: String(row.paymentMode || "Cash"),
          transactionRef: row.transactionRef ? String(row.transactionRef) : undefined,
          status: String(row.status || "paid"),
          paidAt: String(row.paidAt || ""),
          notes: row.notes ? String(row.notes) : undefined,
          collectedBy: row.collectedBy ? String(row.collectedBy) : undefined,
        },
        paymentLibraryInfo
      );
    } catch {
      notifyError("Failed to download receipt PDF.");
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  const handleDownloadExpensePdf = async () => {
    setDownloadingPdf(true);
    try {
      const p = new URLSearchParams({ all: "true" });
      if (expenseFromDate) p.set("from", expenseFromDate);
      if (expenseToDate) p.set("to", expenseToDate);
      if (expenseCategoryFilter) p.set("category", expenseCategoryFilter);
      if (search.trim()) p.set("search", search.trim());

      const res = await fetch(`/api/expenses?${p.toString()}`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(json?.message || "Failed to generate expense PDF.");
        return;
      }
      const list = json?.data?.data || [];
      if (list.length === 0) {
        notifyError("No expenses found for the selected filters.");
        return;
      }
      const library = json?.data?.library || {
        libraryName: "Apna Abhyas Indore",
        address: "",
        phone: "",
        email: "",
      };
      const { downloadExpenseBillPdf } = await import("@/lib/helpers/expense-pdf");
      await downloadExpenseBillPdf(list, library, {
        from: expenseFromDate,
        to: expenseToDate,
        category: expenseCategoryFilter,
        search: search.trim(),
      });
    } catch {
      notifyError("Failed to download PDF. Please try again.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleExportCsv = () => {
    if (rows.length === 0) return;
    const keys = Object.keys(rows[0]).filter(
      (k) => !["_id", "__v", "deletedAt", "password"].includes(k)
    );
    const escape = (v: unknown) => {
      const s = Array.isArray(v) ? v.join("; ") : String(v ?? "");
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csv = [
      keys.join(","),
      ...rows.map((r) => keys.map((k) => escape(r[k])).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${kind}-export-${getTodayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canCreate = [
    "plans",
    "facilities",
    "gallery",
    "reviews",
    "bookings",
    "payments",
    "expenses",
    "attendance",
    "lockers",
    "shifts",
    "notices",
    "coupons",
  ].includes(kind);

  return (
    <>
      <Card title={name}>
        <div className="d-toolbar">
          <input
            type="search"
            className="d-input"
            style={{ maxWidth: 320 }}
            placeholder={`Search ${name.toLowerCase()}...`}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <div className="d-actions">
            <span style={{ fontSize: "0.85rem", color: "#6b5344" }}>
              Total: {totalData}
            </span>
            <button
              type="button"
              className="btn sm ghost"
              onClick={handleExportCsv}
              disabled={rows.length === 0}
              title="Export current view to CSV"
            >
              <FaDownload size={11} /> CSV
            </button>
            {kind === "expenses" && (
              <button
                type="button"
                className="btn sm gold"
                onClick={handleDownloadExpensePdf}
                disabled={downloadingPdf || rows.length === 0}
                title="Download Expense Bill PDF for current filters"
              >
                <FaDownload size={11} /> {downloadingPdf ? "Downloading..." : "Download PDF"}
              </button>
            )}
            {canCreate && (
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  setCreating((c) => {
                    if (c) {
                      setEditingId(null);
                      setForm({});
                      setFormErrors({});
                      setFormTouched({});
                    } else if (kind === "expenses") {
                      loadExpenseCategories();
                    }
                    return !c;
                  });
                  setMsg("");
                  setIsError(false);
                }}
              >
                {creating
                  ? "Close Form"
                  : kind === "bookings"
                    ? "+ Walk-in Booking"
                    : "+ Add New"}
              </button>
            )}
          </div>
        </div>

        {kind === "expenses" && (
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 14,
              padding: "10px 12px",
              borderRadius: 10,
              background: "#faf7f2",
              border: "1px solid #eadfcd",
            }}
          >
            <div>
              <label
                htmlFor="exp-filter-from"
                style={{
                  display: "block",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "#6b5344",
                  textTransform: "uppercase",
                  marginBottom: 3,
                }}
              >
                From Date
              </label>
              <input
                id="exp-filter-from"
                type="date"
                className="d-input"
                style={{ width: 155, padding: "6px 8px" }}
                value={expenseFromDate}
                onChange={(e) => {
                  setExpenseFromDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div>
              <label
                htmlFor="exp-filter-to"
                style={{
                  display: "block",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "#6b5344",
                  textTransform: "uppercase",
                  marginBottom: 3,
                }}
              >
                To Date
              </label>
              <input
                id="exp-filter-to"
                type="date"
                className="d-input"
                style={{ width: 155, padding: "6px 8px" }}
                value={expenseToDate}
                onChange={(e) => {
                  setExpenseToDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div>
              <label
                htmlFor="exp-filter-cat"
                style={{
                  display: "block",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "#6b5344",
                  textTransform: "uppercase",
                  marginBottom: 3,
                }}
              >
                Category
              </label>
              <select
                id="exp-filter-cat"
                className="d-select"
                style={{ width: "auto", minWidth: 150, padding: "6px 8px" }}
                value={expenseCategoryFilter}
                onChange={(e) => {
                  setExpenseCategoryFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Categories</option>
                {expenseCategoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            {(expenseFromDate || expenseToDate || expenseCategoryFilter) && (
              <button
                type="button"
                className="btn sm ghost"
                onClick={() => {
                  setExpenseFromDate("");
                  setExpenseToDate("");
                  setExpenseCategoryFilter("");
                  setPage(1);
                }}
              >
                Clear
              </button>
            )}
          </div>
        )}

        {kind === "bookings" && (() => {
          const confirmedCount = rows.filter((r) => r.status === "confirmed").length;
          const dueCount = rows.filter((r) => {
            const payable = Math.max(0, Number(r.planPrice || 0) - Number(r.discount || 0));
            return Math.max(0, payable - Number(r.amountPaid || 0)) > 0;
          }).length;
          const expiringCount = rows.filter((r) => {
            const rem = getDaysRemaining(r.endDate);
            return r.status === "confirmed" && rem !== null && rem <= 3;
          }).length;

          return (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div className="sr-tabs">
                {[
                  { label: "All", value: "" },
                  { label: "Active", value: "active" },
                  { label: "Expiring (3d)", value: "expiring_soon" },
                  { label: "Expired", value: "expired" },
                ].map((tab) => (
                  <button
                    key={tab.label}
                    type="button"
                    className={`sr-tab ${expiryFilter === tab.value ? "active" : ""}`}
                    onClick={() => {
                      setExpiryFilter(tab.value);
                      setPage(1);
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  fontSize: "0.78rem",
                  fontWeight: 600,
                }}
              >
                <span
                  style={{
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "#ecfdf5",
                    color: "#166534",
                    border: "1px solid #bbf7d0",
                  }}
                >
                  Confirmed: {confirmedCount}
                </span>
                {dueCount > 0 && (
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: "#fef2f2",
                      color: "#b91c1c",
                      border: "1px solid #fecaca",
                    }}
                  >
                    Due: {dueCount}
                  </span>
                )}
                {expiringCount > 0 && (
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: "#fffbeb",
                      color: "#b45309",
                      border: "1px solid #fde68a",
                    }}
                  >
                    Expiring/Expired: {expiringCount}
                  </span>
                )}
              </div>
            </div>
          );
        })()}

        {kind === "reviews" && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div className="sr-tabs">
              {[
                { label: "All", value: "" },
                { label: "Pending", value: "pending" },
                { label: "Approved", value: "approved" },
                { label: "Rejected", value: "rejected" },
              ].map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={`sr-tab ${reviewStatusFilter === tab.value ? "active" : ""}`}
                  onClick={() => {
                    setReviewStatusFilter(tab.value);
                    setPage(1);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              className="d-select"
              style={{ width: "auto", minWidth: 140 }}
              value={reviewRatingFilter}
              aria-label="Filter by rating"
              onChange={(e) => {
                setReviewRatingFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>
        )}

        {msg && (
          <p
            style={{
              color: isError ? "#b91c1c" : "#166534",
              fontSize: "0.9rem",
              marginBottom: 12,
            }}
          >
            {msg}
          </p>
        )}

        <AdminModal
          open={creating}
          onClose={() => {
            setCreating(false);
            setEditingId(null);
            setForm({});
            setFormErrors({});
            setFormTouched({});
            setMsg("");
            setIsError(false);
          }}
          title={
            editingId && kind === "expenses"
              ? "Edit Expense"
              : kind === "bookings"
                ? "New Walk-in Booking"
                : `Add New ${name}`
          }
          maxWidth={kind === "bookings" ? 820 : 680}
        >
          <form onSubmit={handleCreate} noValidate>
            <div className="d-form-grid">
              {kind === "bookings" && (() => {
                const selectedPlan = planOptions.find((p) => p._id === form.planId);
                const planPrice = Number(selectedPlan?.price || 0);
                const discountVal = Math.max(0, Number(form.discount || 0));
                const paidVal = Math.max(0, Number(form.amountPaid || 0));
                const payable = Math.max(0, planPrice - discountVal);
                const due = Math.max(0, payable - paidVal);

                return (
                  <div style={{ gridColumn: "1 / -1", display: "grid", gap: 16 }}>
                    {/* Section 1: Student Details */}
                    <div>
                      <div
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          color: "#5a0b0d",
                          marginBottom: 8,
                          paddingBottom: 4,
                          borderBottom: "1px solid #e7dac6",
                        }}
                      >
                        1. Student Details
                      </div>
                      <div className="d-form-grid" style={{ marginBottom: 0 }}>
                        <div className="stg-field">
                          <label className="stg-label">Email *</label>
                          <CustomerEmailSelect
                            value={form.customerEmail || ""}
                            error={fieldErr("customerEmail")}
                            onChange={(email) => setAndTouch("customerEmail", email)}
                            onSelectCustomer={(customer) => {
                              if (!customer) {
                                setForm((prev) => ({ ...prev, customerId: "" }));
                                return;
                              }
                              setForm((prev) => ({
                                ...prev,
                                customerId: customer._id,
                                customerEmail: customer.email,
                                customerName: customer.name || prev.customerName || "",
                                customerPhone: customer.phone || prev.customerPhone || "",
                              }));
                              setFormTouched((p) => ({ ...p, customerEmail: true }));
                            }}
                          />
                          {fieldErr("customerEmail") && (
                            <p className="stg-field-error">
                              <FaExclamationCircle size={11} />
                              {fieldErr("customerEmail")}
                            </p>
                          )}
                        </div>
                        <div className="stg-field">
                          <label className="stg-label">Student Name *</label>
                          <input
                            className={`stg-input ${fieldErr("customerName") ? "is-error" : ""}`}
                            placeholder="Full name"
                            value={form.customerName || ""}
                            onChange={(e) => setAndTouch("customerName", e.target.value)}
                            onBlur={() => touchField("customerName")}
                          />
                          {fieldErr("customerName") && (
                            <p className="stg-field-error">
                              <FaExclamationCircle size={11} />
                              {fieldErr("customerName")}
                            </p>
                          )}
                        </div>
                        <div className="stg-field">
                          <label className="stg-label">Phone (WhatsApp)</label>
                          <input
                            className={`stg-input ${fieldErr("customerPhone") ? "is-error" : ""}`}
                            placeholder="10-digit mobile"
                            value={form.customerPhone || ""}
                            onChange={(e) => setAndTouch("customerPhone", e.target.value)}
                            onBlur={() => touchField("customerPhone")}
                          />
                          {fieldErr("customerPhone") && (
                            <p className="stg-field-error">
                              <FaExclamationCircle size={11} />
                              {fieldErr("customerPhone")}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Membership & Seat */}
                    <div>
                      <div
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          color: "#5a0b0d",
                          marginBottom: 8,
                          paddingBottom: 4,
                          borderBottom: "1px solid #e7dac6",
                        }}
                      >
                        2. Membership &amp; Seat
                      </div>
                      <div className="d-form-grid" style={{ marginBottom: 0 }}>
                        <div className="stg-field">
                          <label className="stg-label">Plan *</label>
                          <select
                            className={`stg-select ${fieldErr("planId") ? "is-error" : ""}`}
                            value={form.planId || ""}
                            onChange={(e) => {
                              const selected = planOptions.find((p) => p._id === e.target.value);
                              setForm((prev) => ({
                                ...prev,
                                planId: e.target.value,
                                amountPaid: selected ? String(selected.price) : prev.amountPaid || "",
                              }));
                              touchField("planId");
                            }}
                            onBlur={() => touchField("planId")}
                          >
                            <option value="">Select Plan</option>
                            {planOptions.map((p) => (
                              <option key={p._id} value={p._id}>
                                {p.name} — ₹{p.price}
                              </option>
                            ))}
                          </select>
                          {fieldErr("planId") && (
                            <p className="stg-field-error">
                              <FaExclamationCircle size={11} />
                              {fieldErr("planId")}
                            </p>
                          )}
                        </div>
                        <div className="stg-field">
                          <label className="stg-label">Shift</label>
                          <select
                            className="stg-select"
                            value={form.shift || shiftOptions[0] || ""}
                            onChange={(e) => setForm({ ...form, shift: e.target.value })}
                          >
                            {shiftOptions.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="stg-field">
                          <label className="stg-label">Seat No.</label>
                          <SeatAsyncSelect
                            value={form.seatNumber || ""}
                            onChange={(seatNumber) => setForm({ ...form, seatNumber })}
                            placeholder="Auto assign or pick seat..."
                          />
                        </div>
                        <div className="stg-field">
                          <label className="stg-label">Start Date</label>
                          <input
                            type="date"
                            className="stg-input"
                            value={form.startDate || getTodayIso()}
                            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                          />
                        </div>
                        <div className="stg-field">
                          <label className="stg-label">Duration (Days)</label>
                          <input
                            type="number"
                            min={1}
                            className={`stg-input ${fieldErr("durationDays") ? "is-error" : ""}`}
                            value={form.durationDays || "30"}
                            onChange={(e) => setAndTouch("durationDays", e.target.value)}
                            onBlur={() => touchField("durationDays")}
                          />
                          {fieldErr("durationDays") && (
                            <p className="stg-field-error">
                              <FaExclamationCircle size={11} />
                              {fieldErr("durationDays")}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Section 3: Payment Details */}
                    <div>
                      <div
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          color: "#5a0b0d",
                          marginBottom: 8,
                          paddingBottom: 4,
                          borderBottom: "1px solid #e7dac6",
                        }}
                      >
                        3. Payment Details
                      </div>
                      <div className="d-form-grid" style={{ marginBottom: 0 }}>
                        <div className="stg-field">
                          <label className="stg-label">Amount Paid (₹)</label>
                          <input
                            type="number"
                            min={0}
                            className={`stg-input ${fieldErr("amountPaid") ? "is-error" : ""}`}
                            value={form.amountPaid || "0"}
                            onChange={(e) => setAndTouch("amountPaid", e.target.value)}
                            onBlur={() => touchField("amountPaid")}
                          />
                          {fieldErr("amountPaid") && (
                            <p className="stg-field-error">
                              <FaExclamationCircle size={11} />
                              {fieldErr("amountPaid")}
                            </p>
                          )}
                        </div>
                        <div className="stg-field">
                          <label className="stg-label">Discount (₹)</label>
                          <input
                            type="number"
                            min={0}
                            className={`stg-input ${fieldErr("discount") ? "is-error" : ""}`}
                            value={form.discount || "0"}
                            onChange={(e) => setAndTouch("discount", e.target.value)}
                            onBlur={() => touchField("discount")}
                          />
                          {fieldErr("discount") && (
                            <p className="stg-field-error">
                              <FaExclamationCircle size={11} />
                              {fieldErr("discount")}
                            </p>
                          )}
                        </div>
                        <div className="stg-field">
                          <label className="stg-label">Security Deposit (₹)</label>
                          <input
                            type="number"
                            min={0}
                            className={`stg-input ${fieldErr("securityDeposit") ? "is-error" : ""}`}
                            value={form.securityDeposit || "0"}
                            onChange={(e) => setAndTouch("securityDeposit", e.target.value)}
                            onBlur={() => touchField("securityDeposit")}
                          />
                          {fieldErr("securityDeposit") && (
                            <p className="stg-field-error">
                              <FaExclamationCircle size={11} />
                              {fieldErr("securityDeposit")}
                            </p>
                          )}
                        </div>
                        <div className="stg-field">
                          <label className="stg-label">Payment Mode</label>
                          <select
                            className="stg-select"
                            value={form.paymentMode || "Cash"}
                            onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
                          >
                            <option value="Cash">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="Online">Online</option>
                            <option value="Bank">Bank</option>
                          </select>
                        </div>
                      </div>

                      {selectedPlan && (
                        <div
                          style={{
                            marginTop: 10,
                            padding: "8px 12px",
                            borderRadius: 8,
                            background: "#f4ede1",
                            border: "1px solid #e2d3bc",
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 16,
                            fontSize: "0.82rem",
                            color: "#4b3527",
                          }}
                        >
                          <span>
                            Plan Price: <strong>₹{planPrice.toLocaleString("en-IN")}</strong>
                          </span>
                          <span>
                            Payable: <strong>₹{payable.toLocaleString("en-IN")}</strong>
                          </span>
                          <span style={{ color: due > 0 ? "#b91c1c" : "#166534" }}>
                            Due: <strong>₹{due.toLocaleString("en-IN")}</strong>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {kind === "payments" && (
                <>
                  <div className="stg-field">
                    <label className="stg-label">Email ID</label>
                    <CustomerEmailSelect
                      value={form.customerEmail || ""}
                      error={fieldErr("customerEmail")}
                      onChange={(email) => setAndTouch("customerEmail", email)}
                      onSelectCustomer={(customer) => {
                        if (!customer) {
                          setForm((prev) => ({ ...prev, customerId: "" }));
                          return;
                        }
                        setForm((prev) => ({
                          ...prev,
                          customerId: customer._id,
                          customerEmail: customer.email,
                          customerName: customer.name || prev.customerName || "",
                          customerPhone: customer.phone || prev.customerPhone || "",
                        }));
                        setFormTouched((p) => ({ ...p, customerEmail: true }));
                      }}
                    />
                    {fieldErr("customerEmail") && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {fieldErr("customerEmail")}
                      </p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Student Name *</label>
                    <input
                      className={`stg-input ${fieldErr("customerName") ? "is-error" : ""}`}
                      value={form.customerName || ""}
                      onChange={(e) => setAndTouch("customerName", e.target.value)}
                      onBlur={() => touchField("customerName")}
                    />
                    {fieldErr("customerName") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("customerName")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Phone</label>
                    <input
                      className={`stg-input ${fieldErr("customerPhone") ? "is-error" : ""}`}
                      value={form.customerPhone || ""}
                      onChange={(e) => setAndTouch("customerPhone", e.target.value)}
                      onBlur={() => touchField("customerPhone")}
                    />
                    {fieldErr("customerPhone") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("customerPhone")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Plan</label>
                    <select
                      className="stg-select"
                      value={form.planName || ""}
                      onChange={(e) => {
                        const selectedName = e.target.value;
                        const matched = planOptions.find(
                          (p) => String(p.name || "") === selectedName
                        );
                        setForm((prev) => ({
                          ...prev,
                          planName: selectedName,
                          amount:
                            matched && matched.price !== undefined
                              ? String(matched.price)
                              : prev.amount || "",
                        }));
                        if (matched && matched.price !== undefined) {
                          setFormTouched((p) => ({ ...p, amount: true }));
                        }
                      }}
                    >
                      <option value="">Select plan (optional)</option>
                      {planOptions.map((p) => (
                        <option key={p._id} value={String(p.name || "")}>
                          {p.name}
                          {p.price !== undefined ? ` — ₹${p.price}` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Seat No.</label>
                    <SeatAsyncSelect
                      value={form.seatNumber || ""}
                      onChange={(seatNumber) => setForm({ ...form, seatNumber })}
                      placeholder="Select existing seat..."
                    />
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Amount (₹) *</label>
                    <input
                      type="number"
                      min={0}
                      className={`stg-input ${fieldErr("amount") ? "is-error" : ""}`}
                      value={form.amount || ""}
                      onChange={(e) => setAndTouch("amount", e.target.value)}
                      onBlur={() => touchField("amount")}
                    />
                    {fieldErr("amount") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("amount")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Payment Mode</label>
                    <select
                      className="stg-select"
                      value={form.paymentMode || "Cash"}
                      onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
                    >
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="Online">Online</option>
                      <option value="Bank">Bank</option>
                    </select>
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Paid Date</label>
                    <input
                      type="date"
                      className="stg-input"
                      value={form.paidAt || getTodayIso()}
                      onChange={(e) => setForm({ ...form, paidAt: e.target.value })}
                    />
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Transaction Ref / Notes</label>
                    <input
                      className="stg-input"
                      value={form.notes || ""}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    />
                  </div>
                </>
              )}

              {kind === "expenses" && (
                <>
                  <div className="stg-field">
                    <label className="stg-label">Expense Title *</label>
                    <input
                      className={`stg-input ${fieldErr("title") ? "is-error" : ""}`}
                      placeholder="e.g. Electricity Bill"
                      value={form.title || ""}
                      onChange={(e) => setAndTouch("title", e.target.value)}
                      onBlur={() => touchField("title")}
                    />
                    {fieldErr("title") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("title")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">
                      Category{" "}
                      <Link
                        href="/admin/categories?type=expense"
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 600,
                          color: "#7a1c1f",
                          marginLeft: 6,
                          textDecoration: "underline",
                        }}
                      >
                        Manage
                      </Link>
                    </label>
                    <select
                      className={`stg-select ${fieldErr("category") ? "is-error" : ""}`}
                      value={form.category || expenseCategoryOptions[0] || ""}
                      onChange={(e) => setAndTouch("category", e.target.value)}
                    >
                      {expenseCategoryOptions.length === 0 && !form.category && (
                        <option value="">No categories — add in Category module</option>
                      )}
                      {(form.category && !expenseCategoryOptions.includes(form.category)
                        ? [form.category, ...expenseCategoryOptions]
                        : expenseCategoryOptions
                      ).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    {fieldErr("category") && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {fieldErr("category")}
                      </p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Amount (₹) *</label>
                    <input
                      type="number"
                      min={1}
                      className={`stg-input ${fieldErr("amount") ? "is-error" : ""}`}
                      value={form.amount || ""}
                      onChange={(e) => setAndTouch("amount", e.target.value)}
                      onBlur={() => touchField("amount")}
                    />
                    {fieldErr("amount") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("amount")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Date</label>
                    <input
                      type="date"
                      className="stg-input"
                      value={form.date || getTodayIso()}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                    />
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Payment Mode</label>
                    <select
                      className="stg-select"
                      value={form.paymentMode || "Cash"}
                      onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
                    >
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="Bank">Bank</option>
                      <option value="Online">Online</option>
                    </select>
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Note</label>
                    <input
                      className="stg-input"
                      value={form.note || ""}
                      onChange={(e) => setForm({ ...form, note: e.target.value })}
                    />
                  </div>
                </>
              )}

              {kind === "attendance" && (
                <>
                  <div className="stg-field">
                    <label className="stg-label">Student Email (Pass ID) *</label>
                    <input
                      type="email"
                      className={`stg-input ${fieldErr("customerEmail") ? "is-error" : ""}`}
                      placeholder="student@email.com"
                      value={form.customerEmail || ""}
                      onChange={(e) => setAndTouch("customerEmail", e.target.value)}
                      onBlur={() => touchField("customerEmail")}
                    />
                    {fieldErr("customerEmail") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("customerEmail")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Student Name (Optional)</label>
                    <input
                      className={`stg-input ${fieldErr("customerName") ? "is-error" : ""}`}
                      value={form.customerName || ""}
                      onChange={(e) => setAndTouch("customerName", e.target.value)}
                      onBlur={() => touchField("customerName")}
                    />
                    {fieldErr("customerName") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("customerName")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Seat No. (Optional)</label>
                    <input
                      className="stg-input"
                      placeholder="Auto from booking"
                      value={form.seatNumber || ""}
                      onChange={(e) => setForm({ ...form, seatNumber: e.target.value })}
                    />
                  </div>
                </>
              )}

              {kind === "lockers" && (
                <>
                  <div className="stg-field">
                    <label className="stg-label">Locker Number *</label>
                    <input
                      className={`stg-input ${fieldErr("lockerNumber") ? "is-error" : ""}`}
                      placeholder="e.g. L-01"
                      value={form.lockerNumber || ""}
                      onChange={(e) => setAndTouch("lockerNumber", e.target.value)}
                      onBlur={() => touchField("lockerNumber")}
                    />
                    {fieldErr("lockerNumber") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("lockerNumber")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Assigned Student Name</label>
                    <input
                      className="stg-input"
                      value={form.assignedToName || ""}
                      onChange={(e) => setForm({ ...form, assignedToName: e.target.value })}
                    />
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Student Email</label>
                    <input
                      type="email"
                      className={`stg-input ${fieldErr("assignedToEmail") ? "is-error" : ""}`}
                      value={form.assignedToEmail || ""}
                      onChange={(e) => setAndTouch("assignedToEmail", e.target.value)}
                      onBlur={() => touchField("assignedToEmail")}
                    />
                    {fieldErr("assignedToEmail") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("assignedToEmail")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Security Deposit (₹)</label>
                    <input
                      type="number"
                      min={0}
                      className={`stg-input ${fieldErr("depositAmount") ? "is-error" : ""}`}
                      value={form.depositAmount || "0"}
                      onChange={(e) => setAndTouch("depositAmount", e.target.value)}
                      onBlur={() => touchField("depositAmount")}
                    />
                    {fieldErr("depositAmount") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("depositAmount")}</p>
                    )}
                  </div>
                </>
              )}

              {kind === "shifts" && (
                <>
                  <div className="stg-field">
                    <label className="stg-label">Shift Name *</label>
                    <input
                      className={`stg-input ${fieldErr("name") ? "is-error" : ""}`}
                      placeholder="e.g. Morning"
                      value={form.name || ""}
                      onChange={(e) => setAndTouch("name", e.target.value)}
                      onBlur={() => touchField("name")}
                    />
                    {fieldErr("name") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("name")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Start Time *</label>
                    <input
                      className={`stg-input ${fieldErr("startTime") ? "is-error" : ""}`}
                      placeholder="6:00 AM"
                      value={form.startTime || ""}
                      onChange={(e) => setAndTouch("startTime", e.target.value)}
                      onBlur={() => touchField("startTime")}
                    />
                    {fieldErr("startTime") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("startTime")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">End Time *</label>
                    <input
                      className={`stg-input ${fieldErr("endTime") ? "is-error" : ""}`}
                      placeholder="12:00 PM"
                      value={form.endTime || ""}
                      onChange={(e) => setAndTouch("endTime", e.target.value)}
                      onBlur={() => touchField("endTime")}
                    />
                    {fieldErr("endTime") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("endTime")}</p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Price Multiplier</label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      className={`stg-input ${fieldErr("priceMultiplier") ? "is-error" : ""}`}
                      value={form.priceMultiplier || "1"}
                      onChange={(e) => setAndTouch("priceMultiplier", e.target.value)}
                      onBlur={() => touchField("priceMultiplier")}
                    />
                    {fieldErr("priceMultiplier") && (
                      <p className="stg-field-error"><FaExclamationCircle size={11} />{fieldErr("priceMultiplier")}</p>
                    )}
                  </div>
                </>
              )}

              {kind === "notices" && (
                <>
                  <div className="stg-field">
                    <label className="stg-label">Notice Title *</label>
                    <input
                      className={`stg-input ${formTouched.title && formErrors.title ? "is-error" : ""}`}
                      placeholder="e.g. Library Timing Update"
                      value={form.title || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = { ...form, title: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, title: true }));
                        setFormErrors(validateNoticeItem(next));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, title: true }));
                        setFormErrors(validateNoticeItem(form));
                      }}
                    />
                    {formTouched.title && formErrors.title && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.title}
                      </p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Priority</label>
                    <select
                      className="stg-select"
                      value={form.priority || "normal"}
                      onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    >
                      <option value="normal">Normal</option>
                      <option value="important">Important</option>
                    </select>
                  </div>
                  <div className="stg-field" style={{ gridColumn: "1 / -1" }}>
                    <label className="stg-label">Announcement Message *</label>
                    <textarea
                      rows={3}
                      className={`stg-input ${formTouched.message && formErrors.message ? "is-error" : ""}`}
                      placeholder="Write the full announcement message..."
                      value={form.message || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = { ...form, message: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, message: true }));
                        setFormErrors(validateNoticeItem(next));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, message: true }));
                        setFormErrors(validateNoticeItem(form));
                      }}
                    />
                    {formTouched.message && formErrors.message && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.message}
                      </p>
                    )}
                  </div>
                </>
              )}

              {kind === "coupons" && (
                <>
                  <div className="stg-field">
                    <label className="stg-label">Coupon Code *</label>
                    <div className="stg-input-wrap">
                      <input
                        className={`stg-input ${formTouched.code && formErrors.code ? "is-error" : ""}`}
                        placeholder="e.g. STUDY100"
                        value={form.code || ""}
                        onChange={(e) => {
                          const next: Record<string, string> = {
                            ...form,
                            code: e.target.value.toUpperCase(),
                          };
                          setForm(next);
                          setFormTouched((p) => ({ ...p, code: true }));
                          setFormErrors(validateCouponItem(next));
                        }}
                        onBlur={() => {
                          setFormTouched((p) => ({ ...p, code: true }));
                          setFormErrors(validateCouponItem(form));
                        }}
                      />
                      <button
                        type="button"
                        className="stg-btn-secondary"
                        style={{ flexShrink: 0, padding: "0 12px", fontSize: "0.78rem" }}
                        title="Generate random coupon code"
                        onClick={() => {
                          const prefixes = ["ABHYAS", "STUDY", "FOCUS", "SAVE", "INDORE"];
                          const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
                          const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
                          let suffix = "";
                          for (let i = 0; i < 4; i++) {
                            suffix += chars[Math.floor(Math.random() * chars.length)];
                          }
                          const generated = `${prefix}-${suffix}`;
                          const next: Record<string, string> = { ...form, code: generated };
                          setForm(next);
                          setFormTouched((p) => ({ ...p, code: true }));
                          setFormErrors(validateCouponItem(next));
                        }}
                      >
                        <FaMagic size={11} />
                        Generate
                      </button>
                    </div>
                    {formTouched.code && formErrors.code && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.code}
                      </p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Discount Type</label>
                    <select
                      className="stg-select"
                      value={form.discountType || "flat"}
                      onChange={(e) => {
                        const next: Record<string, string> = {
                          ...form,
                          discountType: e.target.value,
                        };
                        setForm(next);
                        setFormErrors(validateCouponItem(next));
                      }}
                    >
                      <option value="flat">Flat (₹)</option>
                      <option value="percent">Percent (%)</option>
                    </select>
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Discount Value *</label>
                    <input
                      type="number"
                      min={1}
                      className={`stg-input ${formTouched.discountValue && formErrors.discountValue ? "is-error" : ""}`}
                      placeholder={form.discountType === "percent" ? "e.g. 20" : "e.g. 100"}
                      value={form.discountValue || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = {
                          ...form,
                          discountValue: e.target.value,
                        };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, discountValue: true }));
                        setFormErrors(validateCouponItem(next));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, discountValue: true }));
                        setFormErrors(validateCouponItem(form));
                      }}
                    />
                    {formTouched.discountValue && formErrors.discountValue && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.discountValue}
                      </p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Valid Till (Optional)</label>
                    <input
                      type="date"
                      className="stg-input"
                      value={form.validTill || ""}
                      onChange={(e) => setForm({ ...form, validTill: e.target.value })}
                    />
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Min Order Amount (₹, 0 = none)</label>
                    <input
                      type="number"
                      min={0}
                      className={`stg-input ${formTouched.minAmount && formErrors.minAmount ? "is-error" : ""}`}
                      placeholder="0"
                      value={form.minAmount || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = {
                          ...form,
                          minAmount: e.target.value,
                        };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, minAmount: true }));
                        setFormErrors(validateCouponItem(next));
                      }}
                    />
                    {formTouched.minAmount && formErrors.minAmount && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.minAmount}
                      </p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Max Uses (0 = unlimited)</label>
                    <input
                      type="number"
                      min={0}
                      className={`stg-input ${formTouched.maxUses && formErrors.maxUses ? "is-error" : ""}`}
                      placeholder="0"
                      value={form.maxUses || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = {
                          ...form,
                          maxUses: e.target.value,
                        };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, maxUses: true }));
                        setFormErrors(validateCouponItem(next));
                      }}
                    />
                    {formTouched.maxUses && formErrors.maxUses && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.maxUses}
                      </p>
                    )}
                  </div>
                </>
              )}

              {kind === "plans" && (
                <>
                  <div className="stg-field">
                    <label className="stg-label">Plan Name *</label>
                    <input
                      className={`stg-input ${formTouched.name && formErrors.name ? "is-error" : ""}`}
                      placeholder="e.g. Full Day Pass"
                      value={form.name || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = { ...form, name: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, name: true }));
                        setFormErrors(validatePlanItem(next));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, name: true }));
                        setFormErrors(validatePlanItem(form));
                      }}
                    />
                    {formTouched.name && formErrors.name && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.name}
                      </p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Duration *</label>
                    <input
                      className={`stg-input ${formTouched.duration && formErrors.duration ? "is-error" : ""}`}
                      placeholder="e.g. 8 Hours / Day"
                      value={form.duration || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = { ...form, duration: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, duration: true }));
                        setFormErrors(validatePlanItem(next));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, duration: true }));
                        setFormErrors(validatePlanItem(form));
                      }}
                    />
                    {formTouched.duration && formErrors.duration && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.duration}
                      </p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Price (₹) *</label>
                    <input
                      type="number"
                      min={0}
                      className={`stg-input ${formTouched.price && formErrors.price ? "is-error" : ""}`}
                      placeholder="e.g. 1200"
                      value={form.price || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = { ...form, price: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, price: true }));
                        setFormErrors(validatePlanItem(next));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, price: true }));
                        setFormErrors(validatePlanItem(form));
                      }}
                    />
                    {formTouched.price && formErrors.price && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.price}
                      </p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Features (comma separated)</label>
                    <input
                      className="stg-input"
                      placeholder="AC, Wi-Fi, Locker"
                      value={form.features || ""}
                      onChange={(e) => setForm({ ...form, features: e.target.value })}
                    />
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Best Value?</label>
                    <select
                      className="stg-select"
                      value={form.isBestValue || "false"}
                      onChange={(e) =>
                        setForm({ ...form, isBestValue: e.target.value })
                      }
                    >
                      <option value="false">No</option>
                      <option value="true">Yes</option>
                    </select>
                  </div>
                </>
              )}

              {kind === "facilities" && (
                <>
                  <div className="stg-field">
                    <label className="stg-label">Facility Name *</label>
                    <input
                      className={`stg-input ${formTouched.name && formErrors.name ? "is-error" : ""}`}
                      placeholder="e.g. High-Speed Wi-Fi"
                      value={form.name || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = { ...form, name: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, name: true }));
                        setFormErrors(validateFacilityItem(next));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, name: true }));
                        setFormErrors(validateFacilityItem(form));
                      }}
                    />
                    {formTouched.name && formErrors.name && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.name}
                      </p>
                    )}
                  </div>
                  <div className="stg-field">
                    <label className="stg-label">Description *</label>
                    <input
                      className={`stg-input ${formTouched.description && formErrors.description ? "is-error" : ""}`}
                      placeholder="Short description of this facility"
                      value={form.description || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = { ...form, description: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, description: true }));
                        setFormErrors(validateFacilityItem(next));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, description: true }));
                        setFormErrors(validateFacilityItem(form));
                      }}
                    />
                    {formTouched.description && formErrors.description && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.description}
                      </p>
                    )}
                  </div>
                  <div className="stg-field" style={{ gridColumn: "1 / -1" }}>
                    <label className="stg-label">Choose Icon</label>
                    <div className="fac-picker">
                      {["Clock", "Wifi", "Snowflake", "Armchair", "BookOpen", "VolumeX", "Plug", "Users", "Sun", "Crown", "Landmark"].map(
                        (iconName) => {
                          const Icon = getLucideIcon(iconName);
                          const selected = (form.icon || "Clock") === iconName;
                          return (
                            <button
                              key={iconName}
                              type="button"
                              className={`fac-picker-btn ${selected ? "active" : ""}`}
                              title={iconName}
                              aria-label={`Select ${iconName} icon`}
                              onClick={() => setForm({ ...form, icon: iconName })}
                            >
                              <Icon size={17} />
                              <span>{iconName}</span>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                </>
              )}

              {kind === "gallery" && (
                <div className="gal-form-layout">
                  <div className="gal-form-fields">
                    <div className="stg-field">
                      <label className="stg-label">Photo Title *</label>
                      <input
                        className={`stg-input ${formTouched.name && formErrors.name ? "is-error" : ""}`}
                        placeholder="e.g. Peaceful Main Study Hall"
                        value={form.name || ""}
                        onChange={(e) => {
                          const next: Record<string, string> = { ...form, name: e.target.value };
                          setForm(next);
                          setFormTouched((p) => ({ ...p, name: true }));
                          setFormErrors(
                            validateGalleryItem({
                              name: next.name,
                              category: next.category || "Study Space",
                              image: next.image,
                            })
                          );
                        }}
                        onBlur={() => {
                          setFormTouched((p) => ({ ...p, name: true }));
                          setFormErrors(
                            validateGalleryItem({
                              name: form.name,
                              category: form.category || "Study Space",
                              image: form.image,
                            })
                          );
                        }}
                      />
                      {formTouched.name && formErrors.name && (
                        <p className="stg-field-error">
                          <FaExclamationCircle size={11} />
                          {formErrors.name}
                        </p>
                      )}
                    </div>

                    <div className="stg-field">
                      <label className="stg-label">Category *</label>
                      <select
                        className={`stg-select ${formTouched.category && formErrors.category ? "is-error" : ""}`}
                        value={form.category || "Study Space"}
                        onChange={(e) => {
                          const next: Record<string, string> = { ...form, category: e.target.value };
                          setForm(next);
                          setFormTouched((p) => ({ ...p, category: true }));
                          setFormErrors(
                            validateGalleryItem({
                              name: next.name,
                              category: next.category,
                              image: next.image,
                            })
                          );
                        }}
                      >
                        <option value="Study Space">Study Space</option>
                        <option value="Seating">Seating</option>
                        <option value="Reading">Reading</option>
                        <option value="Library">Library</option>
                      </select>
                      {formTouched.category && formErrors.category && (
                        <p className="stg-field-error">
                          <FaExclamationCircle size={11} />
                          {formErrors.category}
                        </p>
                      )}
                    </div>

                    <div className="stg-field">
                      <label className="stg-label">Image Path / URL *</label>
                      <input
                        className={`stg-input ${formTouched.image && formErrors.image ? "is-error" : ""}`}
                        placeholder="/images/gallery/study-hall.webp"
                        value={form.image || ""}
                        onChange={(e) => {
                          const next: Record<string, string> = { ...form, image: e.target.value };
                          setForm(next);
                          setFormTouched((p) => ({ ...p, image: true }));
                          setFormErrors(
                            validateGalleryItem({
                              name: next.name,
                              category: next.category || "Study Space",
                              image: next.image,
                            })
                          );
                        }}
                        onBlur={() => {
                          setFormTouched((p) => ({ ...p, image: true }));
                          setFormErrors(
                            validateGalleryItem({
                              name: form.name,
                              category: form.category || "Study Space",
                              image: form.image,
                            })
                          );
                        }}
                      />
                      {formTouched.image && formErrors.image ? (
                        <p className="stg-field-error">
                          <FaExclamationCircle size={11} />
                          {formErrors.image}
                        </p>
                      ) : (
                        <p className="stg-hint">
                          Upload a photo on the right or paste an existing image URL.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="gal-upload-col">
                    <label className="stg-label" style={{ marginBottom: 7 }}>
                      Upload Preview
                    </label>
                    <label className={`gal-dropzone ${form.image ? "has-image" : ""}`}>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        hidden
                        disabled={uploading}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploading(true);
                          try {
                            const fd = new FormData();
                            fd.append("file", file);
                            fd.append("alt", form.name || file.name);
                            const res = await fetch("/api/upload", {
                              method: "POST",
                              body: fd,
                            });
                            const data = await res.json();
                            if (!res.ok) {
                              notifyError(data.message || "Upload failed");
                            } else {
                              setForm((prev) => ({ ...prev, image: data.url }));
                              notifySuccess("Image uploaded successfully!");
                            }
                          } catch {
                            notifyError("Upload error. Please try again.");
                          } finally {
                            setUploading(false);
                            e.target.value = "";
                          }
                        }}
                      />

                      {form.image ? (
                        <div className="gal-preview-box">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={form.image}
                            alt={form.name || "Preview"}
                            className="gal-preview-img"
                          />
                          <div className="gal-preview-overlay">
                            <span>{uploading ? "Uploading..." : "Click to replace image"}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="gal-dropzone-empty">
                          <span className="gal-dropzone-icon">
                            <FaCloudUploadAlt size={22} />
                          </span>
                          <strong>{uploading ? "Uploading image..." : "Click to upload photo"}</strong>
                          <span>JPG, PNG, WebP or GIF • Max 5MB</span>
                        </div>
                      )}
                    </label>

                    {form.image && (
                      <button
                        type="button"
                        className="gal-clear-btn"
                        onClick={() => setForm((prev) => ({ ...prev, image: "" }))}
                      >
                        Remove image
                      </button>
                    )}
                  </div>
                </div>
              )}

              {kind === "reviews" && (
                <>
                  <div className="d-field">
                    <label>Student Name *</label>
                    <input
                      className={`stg-input ${formTouched.name && formErrors.name ? "is-error" : ""}`}
                      placeholder="e.g. Rahul Sharma"
                      value={form.name || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = { ...form, name: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, name: true }));
                        setFormErrors(validateReviewItem({ ...next, rating: next.rating ?? "5" }));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, name: true }));
                        setFormErrors(validateReviewItem({ ...form, rating: form.rating ?? "5" }));
                      }}
                    />
                    {formTouched.name && formErrors.name && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.name}
                      </p>
                    )}
                  </div>
                  <div className="d-field">
                    <label>Role / Exam</label>
                    <input
                      className={`stg-input ${formTouched.role && formErrors.role ? "is-error" : ""}`}
                      placeholder="UPSC Aspirant"
                      value={form.role || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = { ...form, role: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, role: true }));
                        setFormErrors(validateReviewItem({ ...next, rating: next.rating ?? "5" }));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, role: true }));
                        setFormErrors(validateReviewItem({ ...form, rating: form.rating ?? "5" }));
                      }}
                    />
                    {formTouched.role && formErrors.role && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.role}
                      </p>
                    )}
                  </div>
                  <div className="d-field">
                    <label>Rating (1-5) *</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      className={`stg-input ${formTouched.rating && formErrors.rating ? "is-error" : ""}`}
                      value={form.rating ?? "5"}
                      onChange={(e) => {
                        const next = { ...form, rating: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, rating: true }));
                        setFormErrors(validateReviewItem(next));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, rating: true }));
                        setFormErrors(validateReviewItem(form));
                      }}
                    />
                    {formTouched.rating && formErrors.rating && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.rating}
                      </p>
                    )}
                  </div>
                  <div className="d-field">
                    <label>Review Message *</label>
                    <input
                      className={`stg-input ${formTouched.message && formErrors.message ? "is-error" : ""}`}
                      placeholder="Minimum 10 characters..."
                      value={form.message || ""}
                      onChange={(e) => {
                        const next: Record<string, string> = { ...form, message: e.target.value };
                        setForm(next);
                        setFormTouched((p) => ({ ...p, message: true }));
                        setFormErrors(validateReviewItem({ ...next, rating: next.rating ?? "5" }));
                      }}
                      onBlur={() => {
                        setFormTouched((p) => ({ ...p, message: true }));
                        setFormErrors(validateReviewItem({ ...form, rating: form.rating ?? "5" }));
                      }}
                    />
                    {formTouched.message && formErrors.message && (
                      <p className="stg-field-error">
                        <FaExclamationCircle size={11} />
                        {formErrors.message}
                      </p>
                    )}
                  </div>
                </>
              )}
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
                onClick={() => {
                  setCreating(false);
                  setEditingId(null);
                  setForm({});
                  setFormErrors({});
                  setFormTouched({});
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn sm">
                {editingId && kind === "expenses" ? "Update Expense" : "Save"}
              </button>
            </div>
          </form>
        </AdminModal>

        {loading ? (
          <p className="d-empty">Loading...</p>
        ) : (
          <>
            {kind === "bookings" && (
              <Table
                rows={rows}
                empty="No bookings found."
                cols={[
                  {
                    h: "Member",
                    r: (x) => {
                      const initials = String(x.customerName || "M")
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() || "")
                        .join("");
                      return (
                        <div className="cust-member" style={{ minWidth: 190 }}>
                          <span className="cust-avatar">{initials || "M"}</span>
                          <div className="cust-member-meta" style={{ gap: 2 }}>
                            <span className="cust-member-name">{x.customerName}</span>
                            <span
                              className="gal-path"
                              title={x.customerEmail}
                              style={{ maxWidth: 190, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                            >
                              {x.customerEmail}
                            </span>
                            {x.customerPhone && (
                              <span style={{ fontSize: "0.74rem", color: "#7c6252" }}>
                                {x.customerPhone}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    },
                  },
                  {
                    h: "Plan",
                    r: (x) => (
                      <div className="cust-member-meta" style={{ gap: 4, alignItems: "flex-start" }}>
                        <span className="cust-member-name" style={{ whiteSpace: "nowrap" }}>
                          {x.planName}
                        </span>
                        <span className="cust-exam-tag">
                          ₹{Number(x.planPrice || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                    ),
                  },
                  {
                    h: "Seat / Shift",
                    r: (x) => (
                      <div className="cust-member-meta" style={{ gap: 4, alignItems: "flex-start" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: "#f5ebd9",
                            color: "#5a0b0d",
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            border: "1px solid #e2cca2",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {x.seatNumber || "Auto"}
                        </span>
                        <span
                          className="gal-path"
                          title={x.shift}
                          style={{ maxWidth: 165, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                        >
                          {x.shift || "—"}
                        </span>
                      </div>
                    ),
                  },
                  {
                    h: "Validity",
                    r: (x) => {
                      const rem = getDaysRemaining(x.endDate);
                      return (
                        <div className="cust-member-meta" style={{ gap: 3, alignItems: "flex-start" }}>
                          <span style={{ fontSize: "0.8rem", whiteSpace: "nowrap", color: "#3d2c22" }}>
                            {x.startDate} → {x.endDate || "—"}
                          </span>
                          {rem !== null && x.status === "confirmed" && (
                            <span
                              style={{
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                padding: "1px 7px",
                                borderRadius: 999,
                                background: rem < 0 ? "#fee2e2" : rem <= 3 ? "#fef3c7" : "#dcfce7",
                                color: rem < 0 ? "#b91c1c" : rem <= 3 ? "#92400e" : "#166534",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {rem < 0
                                ? `Expired ${Math.abs(rem)}d ago`
                                : rem === 0
                                  ? "Expires Today"
                                  : `${rem}d left`}
                            </span>
                          )}
                        </div>
                      );
                    },
                  },
                  {
                    h: "Fee",
                    r: (x) => {
                      const payable = Math.max(0, (x.planPrice || 0) - (x.discount || 0));
                      const due = Math.max(0, payable - (x.amountPaid || 0));
                      return (
                        <div className="cust-member-meta" style={{ gap: 3, alignItems: "flex-start" }}>
                          <Badge text={x.paymentStatus || "pending"} />
                          <span style={{ fontSize: "0.73rem", color: "#6b5344", whiteSpace: "nowrap" }}>
                            Paid: ₹{Number(x.amountPaid || 0).toLocaleString("en-IN")}
                          </span>
                          {due > 0 && (
                            <span style={{ fontSize: "0.73rem", fontWeight: 700, color: "#b91c1c", whiteSpace: "nowrap" }}>
                              Due: ₹{due.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      );
                    },
                  },
                  { h: "Status", r: (x) => <Badge text={x.status} /> },
                  {
                    h: "Actions",
                    r: (x) => {
                      const payable = Math.max(0, (x.planPrice || 0) - (x.discount || 0));
                      const due = Math.max(0, payable - (x.amountPaid || 0));
                      const waUrl = x.customerPhone
                        ? formatWhatsAppUrl(
                            x.customerPhone,
                            `Hi ${x.customerName}, reminder from Apna Abhyas Indore: Seat ${x.seatNumber || "TBA"} (${x.shift}).${x.endDate ? ` Valid till: ${x.endDate}.` : ""}${due > 0 ? ` Pending fee: ₹${due}.` : ""}`
                          )
                        : "";
                      return (
                        <div className="cust-actions" style={{ flexWrap: "nowrap", gap: 6 }}>
                          {x.status !== "confirmed" && (
                            <button
                              type="button"
                              className="cust-btn cust-btn--activate cust-icon-btn"
                              title="Confirm booking"
                              aria-label="Confirm booking"
                              onClick={() => handlePatch(x._id, { status: "confirmed" })}
                            >
                              <FaCheck size={12} />
                            </button>
                          )}
                          {x.status === "confirmed" && (
                            <button
                              type="button"
                              className="cust-btn cust-btn--edit cust-icon-btn"
                              title="Renew +30 days"
                              aria-label="Renew booking"
                              onClick={() =>
                                handlePatch(x._id, {
                                  action: "renew",
                                  durationDays: x.durationDays || 30,
                                  amountPaid: x.planPrice,
                                  paymentMode: x.paymentMode || "Cash",
                                })
                              }
                            >
                              <FaRedoAlt size={11} />
                            </button>
                          )}
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="cust-btn cust-btn--activate cust-icon-btn"
                              title="Send WhatsApp Reminder"
                              aria-label="Send WhatsApp Reminder"
                            >
                              <FaWhatsapp size={14} />
                            </a>
                          )}
                          {x.status !== "cancelled" && (
                            <button
                              type="button"
                              className="cust-btn cust-btn--deactivate cust-icon-btn"
                              title="Cancel booking"
                              aria-label="Cancel booking"
                              onClick={() => handlePatch(x._id, { status: "cancelled" })}
                            >
                              <FaTimes size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="cust-btn cust-btn--delete cust-icon-btn"
                            title="Delete booking"
                            aria-label="Delete booking"
                            onClick={() => handleDelete(x._id)}
                          >
                            <FaTrash size={12} />
                          </button>
                        </div>
                      );
                    },
                  },
                ]}
              />
            )}

            {kind === "payments" && (
              <Table
                rows={rows}
                empty="No payments recorded yet."
                cols={[
                  {
                    h: "Receipt",
                    r: (x) => (
                      <code
                        style={{
                          padding: "3px 8px",
                          borderRadius: 6,
                          background: "#fcf7f0",
                          border: "1px solid #e4d6c7",
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          color: "#5a0b0d",
                        }}
                      >
                        {x.receiptNumber}
                      </code>
                    ),
                  },
                  {
                    h: "Member",
                    r: (x) => (
                      <div className="cust-member-meta">
                        <span className="cust-member-name">{x.customerName}</span>
                        <span className="gal-path">
                          {x.seatNumber || "—"} {x.planName ? `• ${x.planName}` : ""}
                        </span>
                      </div>
                    ),
                  },
                  {
                    h: "Amount",
                    r: (x) => (
                      <strong style={{ color: "#15803d", fontSize: "0.94rem" }}>
                        ₹{Number(x.amount || 0).toLocaleString("en-IN")}
                      </strong>
                    ),
                  },
                  {
                    h: "Mode",
                    r: (x) => <span className="cust-exam-tag">{x.paymentMode}</span>,
                  },
                  { h: "Date", r: (x) => <span style={{ whiteSpace: "nowrap" }}>{x.paidAt}</span> },
                  { h: "Status", r: (x) => <Badge text={x.status} /> },
                  {
                    h: "Actions",
                    r: (x) => (
                      <div className="cust-actions">
                        <button
                          type="button"
                          className="cust-btn cust-btn--edit"
                          disabled={downloadingReceiptId === x._id}
                          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                          title="Download PDF Fee Receipt"
                          onClick={() => handleDownloadReceiptPdf(x)}
                        >
                          <FaDownload size={11} />{" "}
                          {downloadingReceiptId === x._id ? "..." : "Receipt"}
                        </button>
                        <button
                          type="button"
                          className="cust-btn cust-btn--delete cust-icon-btn"
                          title="Delete payment"
                          aria-label="Delete payment"
                          onClick={() => handleDelete(x._id)}
                        >
                          <FaTrash size={12} />
                        </button>
                      </div>
                    ),
                  },
                ]}
              />
            )}

            {kind === "expenses" && (
              <Table
                rows={rows}
                empty="No expenses recorded yet."
                cols={[
                  { h: "Title", r: (x) => <strong className="cust-member-name">{x.title}</strong> },
                  { h: "Category", r: (x) => <span className="cust-exam-tag">{x.category}</span> },
                  {
                    h: "Amount",
                    r: (x) => (
                      <strong style={{ color: "#b91c1c" }}>
                        ₹{Number(x.amount || 0).toLocaleString("en-IN")}
                      </strong>
                    ),
                  },
                  { h: "Mode", r: (x) => x.paymentMode },
                  { h: "Date", r: (x) => <span style={{ whiteSpace: "nowrap" }}>{x.date}</span> },
                  {
                    h: "Note",
                    r: (x) => (
                      <p
                        className="rev-message rev-message--clamp"
                        title={x.note || ""}
                        style={{ fontStyle: "normal", maxWidth: 260 }}
                      >
                        {x.note || "—"}
                      </p>
                    ),
                  },
                  {
                    h: "Actions",
                    r: (x) => (
                      <div className="cust-actions">
                        <button
                          type="button"
                          className="cust-btn cust-btn--edit cust-icon-btn"
                          title="Edit expense"
                          aria-label="Edit expense"
                          onClick={() => {
                            setEditingId(x._id);
                            setForm({
                              title: String(x.title || ""),
                              category: String(x.category || "Other"),
                              amount: String(x.amount ?? ""),
                              date: String(x.date || getTodayIso()),
                              paymentMode: String(x.paymentMode || "Cash"),
                              note: String(x.note || ""),
                            });
                            setFormErrors({});
                            setFormTouched({});
                            setMsg("");
                            setIsError(false);
                            setCreating(true);
                            if (typeof window !== "undefined") {
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }
                          }}
                        >
                          <FaEdit size={13} />
                        </button>
                        <button
                          type="button"
                          className="cust-btn cust-btn--delete cust-icon-btn"
                          title="Delete expense"
                          aria-label="Delete expense"
                          onClick={() => handleDelete(x._id)}
                        >
                          <FaTrash size={12} />
                        </button>
                      </div>
                    ),
                  },
                ]}
              />
            )}

            {kind === "attendance" && (
              <>
                <div style={{ marginBottom: 14 }}>
                  <LibraryDeskQrCard />
                </div>
                <Table
                  rows={rows}
                  empty="No attendance records yet."
                  cols={[
                    {
                      h: "Student",
                      r: (x) => {
                        const initials = String(x.customerName || "S")
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((w) => w[0]?.toUpperCase() || "")
                          .join("");
                        return (
                          <div className="cust-member">
                            <span className="cust-avatar">{initials || "S"}</span>
                            <div className="cust-member-meta">
                              <span className="cust-member-name">{x.customerName}</span>
                              <span className="gal-path">{x.customerEmail}</span>
                            </div>
                          </div>
                        );
                      },
                    },
                    { h: "Seat", r: (x) => <span className="cust-exam-tag">{x.seatNumber || "—"}</span> },
                    { h: "Date", r: (x) => <span style={{ whiteSpace: "nowrap" }}>{x.date}</span> },
                    { h: "Check-In", r: (x) => x.checkInTime },
                    { h: "Check-Out", r: (x) => x.checkOutTime || "—" },
                    {
                      h: "Status",
                      r: (x) => (
                        <Badge
                          text={
                            x.status === "expired_alert"
                              ? "Alert"
                              : x.checkOutTime
                                ? "Checked Out"
                                : "Checked In"
                          }
                        />
                      ),
                    },
                    {
                      h: "Actions",
                      r: (x) => (
                        <div className="cust-actions">
                          {!x.checkOutTime && (
                            <button
                              type="button"
                              className="cust-btn cust-btn--edit"
                              onClick={async () => {
                                const res = await fetch("/api/attendance", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ id: x._id }),
                                });
                                if (res.ok) {
                                  notifySuccess("Checked out successfully!");
                                  fetchList(page, search);
                                } else {
                                  notifyError("Check-out failed.");
                                }
                              }}
                            >
                              Check Out
                            </button>
                          )}
                        </div>
                      ),
                    },
                  ]}
                />
              </>
            )}

            {kind === "lockers" && (
              <>
                {rows.length > 0 && (
                  <div style={{ marginBottom: 18 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 10,
                        marginBottom: 10,
                      }}
                    >
                      <strong style={{ fontSize: "0.9rem", color: "#4b1214" }}>
                        Locker Cabinet Preview
                      </strong>
                      <div className="lk-legend">
                        <span className="lk-legend-item">
                          <span className="lk-swatch avail" /> Available
                        </span>
                        <span className="lk-legend-item">
                          <span className="lk-swatch occ" /> Occupied
                        </span>
                        <span className="lk-legend-item">
                          <span className="lk-swatch maint" /> Maintenance
                        </span>
                      </div>
                    </div>

                    <div className="lk-cabinet">
                      {rows.map((x) => {
                        const tone =
                          x.status === "available"
                            ? "is-available"
                            : x.status === "occupied"
                              ? "is-occupied"
                              : "is-maintenance";
                        return (
                          <div key={x._id} className={`lk-door ${tone}`}>
                            <div className="lk-vents" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                            </div>

                            <span className="lk-plate">{x.lockerNumber}</span>

                            <div className="lk-latch" aria-hidden="true">
                              <span className="lk-handle" />
                              <span className="lk-keyhole" />
                            </div>

                            <div className="lk-foot">
                              <span>
                                {x.status === "available"
                                  ? "Open"
                                  : x.status === "occupied"
                                    ? "In Use"
                                    : "Repair"}
                              </span>
                              {x.assignedToName && (
                                <span className="lk-sub" title={x.assignedToName}>
                                  {x.assignedToName}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <Table
                rows={rows}
                empty="No lockers found."
                cols={[
                  {
                    h: "Locker",
                    r: (x) => (
                      <div className="cust-member">
                        <span className="fac-icon-badge">
                          <FaKey size={14} />
                        </span>
                        <span className="cust-member-name">{x.lockerNumber}</span>
                      </div>
                    ),
                  },
                  {
                    h: "Assigned To",
                    r: (x) =>
                      x.assignedToName ? (
                        <div className="cust-member-meta">
                          <span className="cust-member-name">{x.assignedToName}</span>
                          <span className="gal-path">{x.assignedToEmail}</span>
                        </div>
                      ) : (
                        "—"
                      ),
                  },
                  {
                    h: "Deposit",
                    r: (x) =>
                      x.depositAmount > 0 ? (
                        <span className="cust-exam-tag">
                          ₹{x.depositAmount} ({x.depositStatus})
                        </span>
                      ) : (
                        "—"
                      ),
                  },
                  {
                    h: "Status",
                    r: (x) => (
                      <Badge
                        text={
                          x.status === "available"
                            ? "Available"
                            : x.status === "occupied"
                              ? "Occupied"
                              : "Maintenance"
                        }
                      />
                    ),
                  },
                  {
                    h: "Actions",
                    r: (x) => (
                      <div className="cust-actions">
                        {x.status === "occupied" && (
                          <button
                            type="button"
                            className="cust-btn cust-btn--edit"
                            onClick={() =>
                              handlePatch(x._id, {
                                assignedToName: "",
                                assignedToEmail: "",
                                status: "available",
                                depositStatus: "refunded",
                              })
                            }
                          >
                            Release
                          </button>
                        )}
                        <button
                          type="button"
                          className="cust-btn cust-btn--delete cust-icon-btn"
                          title="Delete locker"
                          aria-label="Delete locker"
                          onClick={() => handleDelete(x._id)}
                        >
                          <FaTrash size={12} />
                        </button>
                      </div>
                    ),
                  },
                ]}
              />
              </>
            )}

            {kind === "shifts" && (
              <Table
                rows={rows}
                empty="No shifts configured."
                cols={[
                  { h: "Shift Name", r: (x) => <strong className="cust-member-name">{x.name}</strong> },
                  { h: "Timing", r: (x) => <span style={{ whiteSpace: "nowrap" }}>{x.startTime} – {x.endTime}</span> },
                  { h: "Multiplier", r: (x) => <span className="cust-exam-tag">{x.priceMultiplier}x</span> },
                  { h: "Status", r: (x) => <Badge text={x.isActive !== false ? "Active" : "Inactive"} /> },
                  {
                    h: "Actions",
                    r: (x) => {
                      const active = x.isActive !== false;
                      return (
                        <div className="cust-actions">
                          <Link
                            href={`/admin/shifts/${x._id}`}
                            className="cust-btn cust-btn--edit cust-icon-btn"
                            title="Edit shift"
                            aria-label="Edit shift"
                          >
                            <FaEdit size={13} />
                          </Link>
                          <button
                            type="button"
                            className={`cust-btn cust-icon-btn ${
                              active ? "cust-btn--deactivate" : "cust-btn--activate"
                            }`}
                            title={active ? "Disable shift" : "Enable shift"}
                            aria-label={active ? "Disable shift" : "Enable shift"}
                            onClick={() => handlePatch(x._id, { isActive: !active })}
                          >
                            {active ? <FaEyeSlash size={12} /> : <FaEye size={12} />}
                          </button>
                          <button
                            type="button"
                            className="cust-btn cust-btn--delete cust-icon-btn"
                            title="Delete shift"
                            aria-label="Delete shift"
                            onClick={() => handleDelete(x._id)}
                          >
                            <FaTrash size={12} />
                          </button>
                        </div>
                      );
                    },
                  },
                ]}
              />
            )}

            {kind === "notices" && (
              <Table
                rows={rows}
                empty="No notices posted yet."
                cols={[
                  { h: "Title", r: (x) => <strong className="cust-member-name">{x.title}</strong> },
                  {
                    h: "Message",
                    r: (x) => (
                      <p
                        className="rev-message rev-message--clamp"
                        title={x.message || ""}
                        style={{ fontStyle: "normal", maxWidth: 340 }}
                      >
                        {x.message || "—"}
                      </p>
                    ),
                  },
                  {
                    h: "Priority",
                    r: (x) => (
                      <Badge text={x.priority === "important" ? "Important" : "Normal"} />
                    ),
                  },
                  { h: "Status", r: (x) => <Badge text={x.isActive !== false ? "Active" : "Inactive"} /> },
                  {
                    h: "Actions",
                    r: (x) => {
                      const active = x.isActive !== false;
                      return (
                        <div className="cust-actions">
                          <Link
                            href={`/admin/notices/${x._id}`}
                            className="cust-btn cust-btn--edit cust-icon-btn"
                            title="Edit notice"
                            aria-label="Edit notice"
                          >
                            <FaEdit size={13} />
                          </Link>
                          <button
                            type="button"
                            className={`cust-btn cust-icon-btn ${
                              active ? "cust-btn--deactivate" : "cust-btn--activate"
                            }`}
                            title={active ? "Hide notice" : "Show notice"}
                            aria-label={active ? "Hide notice" : "Show notice"}
                            onClick={() => handlePatch(x._id, { isActive: !active })}
                          >
                            {active ? <FaEyeSlash size={12} /> : <FaEye size={12} />}
                          </button>
                          <button
                            type="button"
                            className="cust-btn cust-btn--delete cust-icon-btn"
                            title="Delete notice"
                            aria-label="Delete notice"
                            onClick={() => handleDelete(x._id)}
                          >
                            <FaTrash size={12} />
                          </button>
                        </div>
                      );
                    },
                  },
                ]}
              />
            )}

            {kind === "coupons" && (
              <Table
                rows={rows}
                empty="No coupons created yet."
                cols={[
                  {
                    h: "Code",
                    r: (x) => (
                      <code
                        style={{
                          padding: "4px 9px",
                          borderRadius: 6,
                          background: "#fdf3dc",
                          border: "1px dashed #d4a853",
                          fontWeight: 700,
                          color: "#5a0b0d",
                          letterSpacing: "0.04em",
                        }}
                      >
                        {x.code}
                      </code>
                    ),
                  },
                  {
                    h: "Discount",
                    r: (x) => (
                      <strong style={{ color: "#15803d" }}>
                        {x.discountType === "percent"
                          ? `${x.discountValue}% OFF`
                          : `₹${x.discountValue} OFF`}
                      </strong>
                    ),
                  },
                  { h: "Min Order", r: (x) => (x.minAmount ? `₹${x.minAmount}` : "—") },
                  {
                    h: "Uses",
                    r: (x) => `${x.usedCount || 0} / ${x.maxUses ? x.maxUses : "∞"}`,
                  },
                  { h: "Valid Till", r: (x) => x.validTill || "No expiry" },
                  { h: "Status", r: (x) => <Badge text={x.isActive !== false ? "Active" : "Inactive"} /> },
                  {
                    h: "Actions",
                    r: (x) => {
                      const active = x.isActive !== false;
                      return (
                        <div className="cust-actions">
                          <Link
                            href={`/admin/coupons/${x._id}`}
                            className="cust-btn cust-btn--edit cust-icon-btn"
                            title="Edit coupon"
                            aria-label="Edit coupon"
                          >
                            <FaEdit size={13} />
                          </Link>
                          <button
                            type="button"
                            className={`cust-btn cust-icon-btn ${
                              active ? "cust-btn--deactivate" : "cust-btn--activate"
                            }`}
                            title={active ? "Disable coupon" : "Enable coupon"}
                            aria-label={active ? "Disable coupon" : "Enable coupon"}
                            onClick={() => handlePatch(x._id, { isActive: !active })}
                          >
                            {active ? <FaEyeSlash size={12} /> : <FaEye size={12} />}
                          </button>
                          <button
                            type="button"
                            className="cust-btn cust-btn--delete cust-icon-btn"
                            title="Delete coupon"
                            aria-label="Delete coupon"
                            onClick={() => handleDelete(x._id)}
                          >
                            <FaTrash size={12} />
                          </button>
                        </div>
                      );
                    },
                  },
                ]}
              />
            )}

            {kind === "enquiries" && (
              <Table
                rows={rows}
                empty="No enquiries received yet."
                cols={[
                  {
                    h: "From",
                    r: (x) => {
                      const initials = String(x.name || "E")
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() || "")
                        .join("");
                      return (
                        <div className="cust-member">
                          <span className="cust-avatar">{initials || "E"}</span>
                          <div className="cust-member-meta">
                            <span className="cust-member-name">{x.name}</span>
                            <span className="gal-path">
                              {x.email} {x.phone ? `• ${x.phone}` : ""}
                            </span>
                          </div>
                        </div>
                      );
                    },
                  },
                  { h: "Subject", r: (x) => <strong>{x.subject}</strong> },
                  {
                    h: "Message",
                    r: (x) => (
                      <button
                        type="button"
                        className="cust-btn cust-btn--edit"
                        style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                        onClick={() => setViewEnquiry(x)}
                      >
                        <FaEye size={12} />
                        View
                      </button>
                    ),
                  },
                  { h: "Status", r: (x) => <Badge text={x.status} /> },
                  {
                    h: "Actions",
                    r: (x) => (
                      <div className="cust-actions">
                        {x.status !== "resolved" && (
                          <button
                            type="button"
                            className="cust-btn cust-btn--edit"
                            title="Convert to booking"
                            onClick={async () => {
                              const res = await fetch("/api/bookings", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  customerName: x.name,
                                  customerEmail: x.email,
                                  customerPhone: x.phone || "",
                                  planName: "Standard Enquiry Conversion",
                                  planPrice: 0,
                                  shift: SHIFT_OPTIONS[0],
                                  startDate: getTodayIso(),
                                  notes: `Converted from enquiry: ${x.subject}`,
                                  status: "new",
                                }),
                              });
                              if (res.ok) {
                                await handlePatch(x._id, { status: "resolved" });
                              } else {
                                notifyError("Failed to convert enquiry.");
                              }
                            }}
                          >
                            → Booking
                          </button>
                        )}
                        {x.status !== "resolved" && (
                          <button
                            type="button"
                            className="cust-btn cust-btn--activate cust-icon-btn"
                            title="Mark resolved"
                            aria-label="Mark resolved"
                            onClick={() => handlePatch(x._id, { status: "resolved" })}
                          >
                            <FaCheck size={12} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="cust-btn cust-btn--delete cust-icon-btn"
                          title="Delete enquiry"
                          aria-label="Delete enquiry"
                          onClick={() => handleDelete(x._id)}
                        >
                          <FaTrash size={12} />
                        </button>
                      </div>
                    ),
                  },
                ]}
              />
            )}

            {kind === "plans" && (
              <Table
                rows={rows}
                empty="No membership plans found."
                cols={[
                  {
                    h: "Plan",
                    r: (x) => {
                      const PlanIcon = getLucideIcon(x.icon, x.isBestValue ? undefined : undefined);
                      return (
                        <div className="cust-member">
                          <span className="fac-icon-badge" title={x.icon || "Clock"}>
                            {x.icon ? (
                              <PlanIcon size={16} />
                            ) : x.isBestValue ? (
                              <FaCrown size={15} />
                            ) : (
                              <FaTags size={14} />
                            )}
                          </span>
                          <div className="cust-member-meta">
                            <span className="cust-member-name">{x.name}</span>
                            {x.isBestValue && (
                              <span className="cust-exam-tag">Best Value</span>
                            )}
                          </div>
                        </div>
                      );
                    },
                  },
                  {
                    h: "Duration",
                    r: (x) => <span className="cust-exam-tag">{x.duration}</span>,
                  },
                  {
                    h: "Price",
                    r: (x) => (
                      <strong style={{ color: "#5a0b0d", fontSize: "0.95rem" }}>
                        ₹{Number(x.price || 0).toLocaleString("en-IN")}
                      </strong>
                    ),
                  },
                  {
                    h: "Status",
                    r: (x) => <Badge text={x.isActive !== false ? "Active" : "Inactive"} />,
                  },
                  {
                    h: "Actions",
                    r: (x) => {
                      const active = x.isActive !== false;
                      return (
                        <div className="cust-actions">
                          <Link
                            href={`/admin/plans/${x._id}`}
                            className="cust-btn cust-btn--edit cust-icon-btn"
                            title="Edit plan"
                            aria-label="Edit plan"
                          >
                            <FaEdit size={13} />
                          </Link>
                          <button
                            type="button"
                            className={`cust-btn cust-icon-btn ${
                              active ? "cust-btn--deactivate" : "cust-btn--activate"
                            }`}
                            title={active ? "Disable plan" : "Enable plan"}
                            aria-label={active ? "Disable plan" : "Enable plan"}
                            onClick={() => handlePatch(x._id, { isActive: !active })}
                          >
                            {active ? <FaEyeSlash size={12} /> : <FaEye size={12} />}
                          </button>
                          <button
                            type="button"
                            className="cust-btn cust-btn--delete cust-icon-btn"
                            title="Delete plan"
                            aria-label="Delete plan"
                            onClick={() => handleDelete(x._id)}
                          >
                            <FaTrash size={12} />
                          </button>
                        </div>
                      );
                    },
                  },
                ]}
              />
            )}

            {kind === "facilities" && (
              <Table
                rows={rows}
                empty="No facilities found."
                cols={[
                  {
                    h: "Facility",
                    r: (x) => {
                      const Icon = getLucideIcon(x.icon);
                      return (
                        <div className="cust-member">
                          <span className="fac-icon-badge" title={x.icon || "Clock"}>
                            <Icon size={17} />
                          </span>
                          <div className="cust-member-meta">
                            <span className="cust-member-name">{x.name}</span>
                            {x.icon && <span className="gal-path">{x.icon}</span>}
                          </div>
                        </div>
                      );
                    },
                  },
                  {
                    h: "Description",
                    r: (x) => (
                      <p
                        className="rev-message rev-message--clamp"
                        title={x.description || ""}
                        style={{ fontStyle: "normal", maxWidth: 360 }}
                      >
                        {x.description || "—"}
                      </p>
                    ),
                  },
                  {
                    h: "Status",
                    r: (x) => <Badge text={x.isActive !== false ? "Active" : "Inactive"} />,
                  },
                  {
                    h: "Actions",
                    r: (x) => {
                      const active = x.isActive !== false;
                      return (
                        <div className="cust-actions">
                          <Link
                            href={`/admin/facilities/${x._id}`}
                            className="cust-btn cust-btn--edit cust-icon-btn"
                            title="Edit facility"
                            aria-label="Edit facility"
                          >
                            <FaEdit size={13} />
                          </Link>
                          <button
                            type="button"
                            className={`cust-btn cust-icon-btn ${
                              active ? "cust-btn--deactivate" : "cust-btn--activate"
                            }`}
                            title={active ? "Disable facility" : "Enable facility"}
                            aria-label={active ? "Disable facility" : "Enable facility"}
                            onClick={() => handlePatch(x._id, { isActive: !active })}
                          >
                            {active ? <FaEyeSlash size={12} /> : <FaEye size={12} />}
                          </button>
                          <button
                            type="button"
                            className="cust-btn cust-btn--delete cust-icon-btn"
                            title="Delete facility"
                            aria-label="Delete facility"
                            onClick={() => handleDelete(x._id)}
                          >
                            <FaTrash size={12} />
                          </button>
                        </div>
                      );
                    },
                  },
                ]}
              />
            )}

            {kind === "gallery" && (
              <Table
                rows={rows}
                empty="No gallery items found."
                cols={[
                  {
                    h: "Photo",
                    r: (x) =>
                      x.image ? (
                        <a
                          href={x.image}
                          target="_blank"
                          rel="noreferrer"
                          className="gal-thumb-link"
                          title="Open full image"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={x.image} alt={x.name || "Gallery"} className="gal-thumb" />
                        </a>
                      ) : (
                        <span className="gal-thumb-empty">—</span>
                      ),
                  },
                  {
                    h: "Title",
                    r: (x) => (
                      <div className="cust-member-meta">
                        <span className="cust-member-name">{x.name}</span>
                        {x.image && <span className="gal-path">{x.image}</span>}
                      </div>
                    ),
                  },
                  {
                    h: "Category",
                    r: (x) =>
                      x.category ? (
                        <span className="cust-exam-tag">{x.category}</span>
                      ) : (
                        "—"
                      ),
                  },
                  {
                    h: "Status",
                    r: (x) => <Badge text={x.isActive !== false ? "Active" : "Inactive"} />,
                  },
                  {
                    h: "Actions",
                    r: (x) => {
                      const active = x.isActive !== false;
                      return (
                        <div className="cust-actions">
                          <button
                            type="button"
                            className={`cust-btn cust-icon-btn ${
                              active ? "cust-btn--deactivate" : "cust-btn--activate"
                            }`}
                            title={active ? "Hide from gallery" : "Show in gallery"}
                            aria-label={active ? "Hide from gallery" : "Show in gallery"}
                            onClick={() => handlePatch(x._id, { isActive: !active })}
                          >
                            {active ? <FaEyeSlash size={13} /> : <FaEye size={13} />}
                          </button>
                          <button
                            type="button"
                            className="cust-btn cust-btn--delete cust-icon-btn"
                            title="Delete item"
                            aria-label="Delete item"
                            onClick={() => handleDelete(x._id)}
                          >
                            <FaTrash size={12} />
                          </button>
                        </div>
                      );
                    },
                  },
                ]}
              />
            )}

            {kind === "reviews" && (
              <Table
                rows={rows}
                empty="No student reviews found."
                cols={[
                  {
                    h: "Student",
                    r: (x) => {
                      const initials = String(x.name || "S")
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() || "")
                        .join("");
                      return (
                        <div className="cust-member">
                          <span
                            className="cust-avatar"
                            style={x.image ? { overflow: "hidden", padding: 0 } : undefined}
                          >
                            {x.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={String(x.image)}
                                alt={String(x.name || "Student")}
                                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                              />
                            ) : (
                              initials || "S"
                            )}
                          </span>
                          <div className="cust-member-meta">
                            <span className="cust-member-name">{x.name}</span>
                            {x.role && <span className="cust-exam-tag">{x.role}</span>}
                          </div>
                        </div>
                      );
                    },
                  },
                  {
                    h: "Rating",
                    r: (x) => {
                      const r = Math.max(0, Math.min(5, Number(x.rating || 0)));
                      return (
                        <div className="rev-rating" title={`${r} out of 5`}>
                          <div className="rev-stars">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <FaStar
                                key={star}
                                size={13}
                                color={star <= r ? "#d4a853" : "#e3d6c8"}
                              />
                            ))}
                          </div>
                          <span className="rev-score">{r.toFixed(1)}</span>
                        </div>
                      );
                    },
                  },
                  {
                    h: "Review",
                    r: (x) => (
                      <button
                        type="button"
                        className="cust-btn cust-btn--edit"
                        style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                        onClick={() => setViewReview(x)}
                      >
                        <FaEye size={12} />
                        View
                      </button>
                    ),
                  },
                  {
                    h: "Status",
                    r: (x) => <Badge text={x.status || "pending"} />,
                  },
                  {
                    h: "Actions",
                    r: (x) => (
                      <div className="cust-actions">
                        <Link
                          href={`/admin/reviews/${x._id}`}
                          className="cust-btn cust-btn--edit cust-icon-btn"
                          title="Edit review"
                          aria-label="Edit review"
                        >
                          <FaEdit size={13} />
                        </Link>
                        {x.status !== "approved" && (
                          <button
                            type="button"
                            className="cust-btn cust-btn--activate cust-icon-btn"
                            title="Approve review"
                            aria-label="Approve review"
                            onClick={() => handlePatch(x._id, { status: "approved" })}
                          >
                            <FaCheck size={12} />
                          </button>
                        )}
                        {x.status !== "rejected" && (
                          <button
                            type="button"
                            className="cust-btn cust-btn--deactivate cust-icon-btn"
                            title="Reject review"
                            aria-label="Reject review"
                            onClick={() => handlePatch(x._id, { status: "rejected" })}
                          >
                            <FaTimes size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="cust-btn cust-btn--delete cust-icon-btn"
                          title="Delete review"
                          aria-label="Delete review"
                          onClick={() => handleDelete(x._id)}
                        >
                          <FaTrash size={12} />
                        </button>
                      </div>
                    ),
                  },
                ]}
              />
            )}

            {kind === "customers" && (
              <Table
                rows={rows}
                empty="No registered members found."
                cols={[
                  {
                    h: "Member",
                    r: (x) => {
                      const initials = String(x.name || "M")
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() || "")
                        .join("");
                      return (
                        <div className="cust-member">
                          <span className="cust-avatar">{initials || "M"}</span>
                          <div className="cust-member-meta">
                            <span className="cust-member-name">{x.name}</span>
                            {x.examTarget && (
                              <span className="cust-exam-tag">{x.examTarget}</span>
                            )}
                          </div>
                        </div>
                      );
                    },
                  },
                  {
                    h: "Contact",
                    r: (x) => {
                      const realEmail =
                        x.email && !String(x.email).endsWith("@otp.apnaabhyasindore.com")
                          ? String(x.email)
                          : "";
                      return (
                        <div className="cust-contact">
                          {x.phone && (
                            <span className="cust-contact-row">
                              <a href={`tel:${x.phone}`}>{x.phone}</a>
                            </span>
                          )}
                          {realEmail && (
                            <span className="cust-contact-row">
                              <a href={`mailto:${realEmail}`}>{realEmail}</a>
                            </span>
                          )}
                          {!x.phone && !realEmail && <span>—</span>}
                          {x.emergencyContact && (
                            <span className="cust-ice">ICE: {x.emergencyContact}</span>
                          )}
                        </div>
                      );
                    },
                  },
                  {
                    h: "KYC Verification",
                    r: (x) =>
                      x.idType ? (
                        <span className="cust-kyc cust-kyc--verified">
                          {x.idType}: {x.idNumber || "—"}
                        </span>
                      ) : (
                        <span className="cust-kyc cust-kyc--pending">KYC Pending</span>
                      ),
                  },
                  {
                    h: "Status",
                    r: (x) => <Badge text={x.isActive !== false ? "Active" : "Inactive"} />,
                  },
                  {
                    h: "Actions",
                    r: (x) => {
                      const active = x.isActive !== false;
                      return (
                        <div className="cust-actions">
                          <button
                            type="button"
                            className={`cust-btn ${
                              active ? "cust-btn--deactivate" : "cust-btn--activate"
                            }`}
                            onClick={() => handlePatch(x._id, { isActive: !active })}
                          >
                            {active ? "Deactivate" : "Activate"}
                          </button>
                          <Link
                            href={`/admin/customers/${x._id}`}
                            className="cust-btn cust-btn--edit cust-icon-btn"
                            title="Edit member"
                            aria-label="Edit member"
                          >
                            <FaEdit size={13} />
                          </Link>
                          <button
                            type="button"
                            className="cust-btn cust-btn--delete cust-icon-btn"
                            title="Delete member"
                            aria-label="Delete member"
                            onClick={() => handleDelete(x._id)}
                          >
                            <FaTrash size={12} />
                          </button>
                        </div>
                      );
                    },
                  },
                ]}
              />
            )}
          </>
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

      {kind === "enquiries" && viewEnquiry && (
        <div
          className="rev-modal-overlay"
          onClick={() => setViewEnquiry(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Enquiry message details"
        >
          <div className="rev-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rev-modal-head">
              <div className="cust-member">
                <span className="cust-avatar">
                  {String(viewEnquiry.name || "E")
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || "")
                    .join("") || "E"}
                </span>
                <div className="cust-member-meta">
                  <span className="cust-member-name" style={{ fontSize: "1.02rem" }}>
                    {viewEnquiry.name}
                  </span>
                  <span className="gal-path">
                    {viewEnquiry.email}
                    {viewEnquiry.phone ? ` • ${viewEnquiry.phone}` : ""}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="cust-btn cust-btn--delete cust-icon-btn"
                aria-label="Close modal"
                onClick={() => setViewEnquiry(null)}
              >
                <FaTimes size={13} />
              </button>
            </div>

            <div className="rev-modal-meta">
              <span className="cust-exam-tag" style={{ fontSize: "0.78rem" }}>
                {viewEnquiry.subject || "General Enquiry"}
              </span>
              <Badge text={viewEnquiry.status || "new"} />
            </div>

            <div className="rev-modal-body">
              <p style={{ fontStyle: "normal" }}>
                {viewEnquiry.message || "No message provided."}
              </p>
            </div>

            <div className="rev-modal-foot">
              {viewEnquiry.status !== "resolved" && (
                <button
                  type="button"
                  className="cust-btn cust-btn--edit"
                  onClick={async () => {
                    const res = await fetch("/api/bookings", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        customerName: viewEnquiry.name,
                        customerEmail: viewEnquiry.email,
                        customerPhone: viewEnquiry.phone || "",
                        planName: "Standard Enquiry Conversion",
                        planPrice: 0,
                        shift: SHIFT_OPTIONS[0],
                        startDate: getTodayIso(),
                        notes: `Converted from enquiry: ${viewEnquiry.subject}`,
                        status: "new",
                      }),
                    });
                    if (res.ok) {
                      await handlePatch(viewEnquiry._id, { status: "resolved" });
                      setViewEnquiry({ ...viewEnquiry, status: "resolved" });
                    } else {
                      notifyError("Failed to convert enquiry.");
                    }
                  }}
                >
                  → Booking
                </button>
              )}
              {viewEnquiry.status !== "resolved" && (
                <button
                  type="button"
                  className="cust-btn cust-btn--activate"
                  onClick={async () => {
                    await handlePatch(viewEnquiry._id, { status: "resolved" });
                    setViewEnquiry({ ...viewEnquiry, status: "resolved" });
                  }}
                >
                  Mark Resolved
                </button>
              )}
              <button
                type="button"
                className="stg-btn-secondary"
                style={{ padding: "7px 14px", fontSize: "0.82rem" }}
                onClick={() => setViewEnquiry(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {kind === "reviews" && viewReview && (
        <div
          className="rev-modal-overlay"
          onClick={() => setViewReview(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Review details"
        >
          <div className="rev-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rev-modal-head">
              <div className="cust-member">
                <span className="cust-avatar">
                  {String(viewReview.name || "S")
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || "")
                    .join("") || "S"}
                </span>
                <div className="cust-member-meta">
                  <span className="cust-member-name" style={{ fontSize: "1.02rem" }}>
                    {viewReview.name}
                  </span>
                  {viewReview.role && (
                    <span className="cust-exam-tag">{viewReview.role}</span>
                  )}
                </div>
              </div>

              <button
                type="button"
                className="cust-btn cust-btn--delete cust-icon-btn"
                aria-label="Close modal"
                onClick={() => setViewReview(null)}
              >
                <FaTimes size={13} />
              </button>
            </div>

            <div className="rev-modal-meta">
              <div className="rev-rating">
                <div className="rev-stars">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <FaStar
                      key={star}
                      size={15}
                      color={star <= Number(viewReview.rating || 0) ? "#d4a853" : "#e3d6c8"}
                    />
                  ))}
                </div>
                <span className="rev-score">
                  {Math.max(0, Math.min(5, Number(viewReview.rating || 0))).toFixed(1)} / 5
                </span>
              </div>
              <Badge text={viewReview.status || "pending"} />
            </div>

            <div className="rev-modal-body">
              <p>{viewReview.message || "No message provided."}</p>
            </div>

            <div className="rev-modal-foot">
              {viewReview.status !== "approved" && (
                <button
                  type="button"
                  className="cust-btn cust-btn--activate"
                  onClick={async () => {
                    await handlePatch(viewReview._id, { status: "approved" });
                    setViewReview({ ...viewReview, status: "approved" });
                  }}
                >
                  Approve
                </button>
              )}
              {viewReview.status !== "rejected" && (
                <button
                  type="button"
                  className="cust-btn cust-btn--deactivate"
                  onClick={async () => {
                    await handlePatch(viewReview._id, { status: "rejected" });
                    setViewReview({ ...viewReview, status: "rejected" });
                  }}
                >
                  Reject
                </button>
              )}
              <button
                type="button"
                className="stg-btn-secondary"
                style={{ padding: "7px 14px", fontSize: "0.82rem" }}
                onClick={() => setViewReview(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
