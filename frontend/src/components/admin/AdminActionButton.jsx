const icons = {
  view: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.5" /></>,
  edit: <><path d="M13.5 5.5 18.5 10.5" /><path d="m4 20 4.2-1 10.9-10.9a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z" /><path d="M13 5h-7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-7" /></>,
  delete: <><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="m6 7 1 13h10l1-13" /><path d="M10 11v5M14 11v5" /></>,
};

const styles = {
  view: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100 focus-visible:ring-emerald-300",
  edit: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-100 focus-visible:ring-blue-300",
  delete: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-100 focus-visible:ring-red-300",
};

const defaultLabels = { view: "View", edit: "Edit", delete: "Delete" };

export default function AdminActionButton({ action, label, compact = false, className = "", ...props }) {
  const accessibleLabel = label || defaultLabels[action];
  const sizeClass = compact ? "h-8 w-8 rounded-md" : "h-9 w-9 rounded-lg";
  const iconClass = compact ? "h-4 w-4" : "h-[18px] w-[18px]";

  return <button
    {...props}
    type={props.type || "button"}
    aria-label={accessibleLabel}
    title={accessibleLabel}
    className={`inline-grid shrink-0 place-items-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${sizeClass} ${styles[action]} ${className}`}
  >
    <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[action]}
    </svg>
  </button>;
}
