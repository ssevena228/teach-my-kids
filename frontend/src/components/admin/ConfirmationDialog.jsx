import { useEffect } from "react";

const ConfirmationDialog = ({ open, title, message, confirmLabel = "Delete", confirmDisabled = false, busy = false, onConfirm, onCancel }) => {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => { if (event.key === "Escape" && !busy) onCancel(); };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [busy, onCancel, open]);

  if (!open) return null;
  return <div className="fixed inset-0 z-[70] grid place-items-end overflow-y-auto bg-slate-950/50 p-2 sm:place-items-center sm:p-4" role="alertdialog" aria-modal="true" aria-labelledby="confirmation-title" aria-describedby="confirmation-message">
    <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
      <div className="grid h-11 w-11 place-items-center rounded-full bg-red-50 text-xl text-red-600" aria-hidden="true">!</div>
      <h2 id="confirmation-title" className="mt-4 text-lg font-bold text-slate-950">{title}</h2>
      <p id="confirmation-message" className="mt-2 text-sm leading-6 text-slate-600">{message}</p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={busy} aria-label="Close" title="Close" className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">✕</button>
        <button type="button" onClick={onConfirm} disabled={busy || confirmDisabled} className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{busy ? "Processing..." : confirmLabel}</button>
      </div>
    </div>
  </div>;
};

export default ConfirmationDialog;
