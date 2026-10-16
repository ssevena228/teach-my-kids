const money = (value) => `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function AssignmentFeeBreakdown({ finance, showMargin = false }) {
  if (finance?.parentTotal == null) return null;
  return <dl className="grid gap-3 rounded-lg border border-indigo-100 bg-indigo-50/60 p-4 text-sm sm:grid-cols-2">
    <div><dt className="text-xs text-slate-500">Tuition fee before GST</dt><dd className="mt-1 font-semibold text-slate-800">{money(finance.baseFee)}</dd></div>
    <div><dt className="text-xs text-slate-500">GST ({Number(finance.gstRate)}% · {finance.gstMode === "inclusive" ? "included" : "added"})</dt><dd className="mt-1 font-semibold text-slate-800">{money(finance.gstAmount)}</dd></div>
    <div><dt className="text-xs text-indigo-700">Parent total / {finance.feeCycle || "monthly"}</dt><dd className="mt-1 text-lg font-bold text-indigo-900">{money(finance.parentTotal)}</dd></div>
    {showMargin && <div><dt className="text-xs text-slate-500">Platform margin before GST</dt><dd className="mt-1 font-semibold text-slate-800">{money(finance.platformMargin)}</dd></div>}
  </dl>;
}
