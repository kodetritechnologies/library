import type { ReactNode } from "react";

const TONE: Record<string, string> = { Active: "good", approved: "good", confirmed: "good", new: "warn", pending: "warn", rejected: "bad", cancelled: "bad" };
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
