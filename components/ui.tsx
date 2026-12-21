import type { ReactNode } from "react";
import type { PaginationMeta } from "@/lib/helpers/paginate";

const TONE: Record<string, string> = {
  Active: "good",
  Available: "good",
  "Checked In": "good",
  Normal: "good",
  approved: "good",
  confirmed: "good",
  paid: "good",
  resolved: "good",
  new: "warn",
  pending: "warn",
  Occupied: "warn",
  partial: "warn",
  rejected: "bad",
  cancelled: "bad",
  Inactive: "bad",
  inactive: "bad",
  Important: "bad",
  Maintenance: "bad",
  Alert: "bad",
  unpaid: "bad",
};
export const Badge = ({ text }: { text: string }) => <span className={`d-badge ${TONE[text] ?? ""}`}>{text}</span>;
export const PageHead = ({ title, sub }: { title: string; sub?: string }) => (<div className="d-head"><h1 className="script">{title}</h1>{sub && <p>{sub}</p>}</div>);
export const Card = ({ title, children }: { title?: string; children: ReactNode }) => (<section className="d-card">{title && <h2>{title}</h2>}{children}</section>);
export const Stat = ({ label, value, note }: { label: string; value: string; note?: string }) => (<div className="d-card d-stat"><small>{label}</small><b>{value}</b>{note && <em>{note}</em>}</div>);

export interface Col<T> { h: string; r: (x: T) => ReactNode }
export function Table<T>({ cols, rows, empty = "Nothing to show yet." }: { cols: Col<T>[]; rows: T[]; empty?: string }) {
  if (!rows.length) return <p className="d-empty">{empty}</p>;
  return (
    <div className="d-scroll"><table className="d-table">
      <thead><tr>{cols.map((c) => <th key={c.h}>{c.h}</th>)}</tr></thead>
      <tbody>{rows.map((x, i) => <tr key={i}>{cols.map((c) => <td key={c.h}>{c.r(x)}</td>)}</tr>)}</tbody>
    </table></div>
  );
}

export function Pagination({
  pagination,
  onPageChange,
  onLimitChange,
  loading = false,
  pageSizes = [5, 10, 20, 50],
}: {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  loading?: boolean;
  pageSizes?: number[];
}) {
  if (pagination.total === 0) return null;
  const start = (pagination.page - 1) * pagination.limit + 1;
  const end = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="d-pagination">
      <div className="d-pagination-info">
        Showing <strong>{start}–{end}</strong> of <strong>{pagination.total}</strong>
      </div>

      <div className="d-pagination-controls">
        {onLimitChange && (
          <select
            className="d-pagination-select"
            value={pagination.limit}
            disabled={loading}
            aria-label="Rows per page"
            onChange={(e) => onLimitChange(Number(e.target.value))}
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          className="d-pagination-btn"
          disabled={loading || !pagination.hasPrev}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          ← Prev
        </button>

        <span className="d-pagination-page">
          Page <strong>{pagination.page}</strong> / {pagination.totalPages}
        </span>

        <button
          type="button"
          className="d-pagination-btn"
          disabled={loading || !pagination.hasNext}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
