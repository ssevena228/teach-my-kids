import { label } from "../format.js";
export function FinanceStatus({ value }) {
  const tone = value === "paid" ? "bg-emerald-50 text-emerald-700" : ["overdue", "void", "reversed"].includes(value) ? "bg-red-50 text-red-700" : ["draft", "partially_paid"].includes(value) ? "bg-amber-50 text-amber-800" : "bg-indigo-50 text-indigo-700";
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{label(value)}</span>;
}
