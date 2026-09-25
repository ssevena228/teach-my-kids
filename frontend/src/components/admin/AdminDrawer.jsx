import { useEffect } from "react";

const AdminDrawer = ({ open, title, description, onClose, children }) => {
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", closeOnEscape); };
  }, [onClose, open]);

  if (!open) return null;
  return <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="admin-drawer-title">
    <button type="button" onClick={onClose} className="absolute inset-0 cursor-default bg-slate-950/45 backdrop-blur-[1px]" aria-label="Close form" />
    <section className="absolute inset-y-0 right-0 flex w-full max-w-3xl flex-col bg-slate-50 shadow-2xl">
      <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 sm:px-7 sm:py-4">
        <div><h2 id="admin-drawer-title" className="text-lg font-bold sm:text-xl text-slate-950">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">{description}</p></div>
        <button type="button" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-slate-200 text-xl text-slate-500 transition hover:bg-slate-100" aria-label="Close">×</button>
      </header>
      <div className="flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-5 md:p-7">{children}</div>
    </section>
  </div>;
};

export default AdminDrawer;
