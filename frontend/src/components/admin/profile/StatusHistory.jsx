import { useState } from "react";

export default function StatusHistory({ items = [], formatStatus, getLabel }) {
  const [expanded, setExpanded] = useState(false);
  const orderedItems = [...items].reverse();
  const visibleItems = expanded ? orderedItems : orderedItems.slice(0, 2);
  const canToggle = orderedItems.length > 2;

  const itemLabel = (item) => {
    if (getLabel) return getLabel(item);
    return `${item.from ? `${formatStatus(item.from)} → ` : ""}${formatStatus(item.to)}`;
  };

  return <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
    <div className="flex items-center justify-between gap-3">
      <div>
        <h3 className="font-semibold text-slate-900">Status history</h3>
        {canToggle && <p className="mt-1 text-xs text-slate-400">{expanded ? `Showing all ${orderedItems.length} updates` : `Latest 2 of ${orderedItems.length} updates`}</p>}
      </div>
      {canToggle && <button
        type="button"
        onClick={() => setExpanded((current) => !current)}
        aria-expanded={expanded}
        aria-label={expanded ? "Show only latest two status updates" : "Show complete status history"}
        title={expanded ? "Collapse status history" : "View complete status history"}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-indigo-200 bg-indigo-50 text-indigo-600 transition hover:border-indigo-300 hover:bg-indigo-100"
      >
        <svg viewBox="0 0 20 20" className={`h-4 w-4 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>}
    </div>

    <div className="mt-4 space-y-3">
      {visibleItems.map((item, index) => <div key={`${item.changedAt}-${index}`} className="border-l-2 border-indigo-200 pl-3">
        <div className="text-sm font-medium text-slate-800">{itemLabel(item)}</div>
        <div className="text-xs text-slate-500">{new Date(item.changedAt).toLocaleString("en-IN")} · {item.changedBy}</div>
        {item.note && <div className="mt-1 text-xs text-slate-600">{item.note}</div>}
      </div>)}
      {!visibleItems.length && <p className="text-sm text-slate-500">No status updates recorded yet.</p>}
    </div>
  </section>;
}
