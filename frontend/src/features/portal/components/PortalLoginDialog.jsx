import { useEffect } from "react";
import PortalBrandMark from "./PortalBrandMark.jsx";
import PortalLoginForm from "./PortalLoginForm.jsx";

const PortalLoginDialog = ({ role, onClose, onSuccess }) => {
  useEffect(() => {
    if (!role) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => { if (event.key === "Escape") onClose(); };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", closeOnEscape); };
  }, [onClose, role]);

  if (!role) return null;
  const title = role === "teacher" ? "Teacher login" : "Student login";
  return <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="portal-login-title">
    <button type="button" className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Close login popup" />
    <section className="relative w-full max-w-md rounded-3xl border border-violet-100 bg-white p-6 shadow-2xl sm:p-8">
      <div className="flex items-start justify-between gap-4"><div><PortalBrandMark /><h2 id="portal-login-title" className="mt-4 text-2xl font-bold text-slate-950">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">Use the ID provided by the admin and your portal password.</p></div><button type="button" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-slate-200 text-xl text-slate-500 hover:bg-slate-100" aria-label="Close">×</button></div>
      <div className="mt-6"><PortalLoginForm key={role} role={role} onSuccess={onSuccess} autoFocus /></div>
      <p className="mt-5 text-center text-xs leading-5 text-slate-500">Portal access must be approved by the admin.</p>
    </section>
  </div>;
};

export default PortalLoginDialog;
