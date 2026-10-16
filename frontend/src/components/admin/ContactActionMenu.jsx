import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const PhoneIcon = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1z" /></svg>;
const WhatsAppIcon = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.8 7.4L3 20.5l1.6-5A8.5 8.5 0 1 1 21 11.5Z" /><path d="M8.7 8.4c.6 3.2 2.1 4.8 5.4 5.6" /></svg>;

const whatsappNumber = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "").replace(/^0+/, "");
  return digits.length === 10 ? `91${digits}` : digits;
};

const ContactActionMenu = ({ phone, name = "contact" }) => {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const whatsapp = whatsappNumber(phone);

  const updatePosition = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({ left: Math.max(8, Math.min(rect.left, window.innerWidth - 104)), top: rect.bottom + 6 });
  };

  const toggle = () => {
    if (!open) updatePosition();
    setOpen((value) => !value);
  };

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => { if (!buttonRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setOpen(false); };
    const closeOnEscape = (event) => { if (event.key === "Escape") setOpen(false); };
    const reposition = () => updatePosition();
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeOnEscape); window.removeEventListener("resize", reposition); window.removeEventListener("scroll", reposition, true); };
  }, [open]);

  if (!phone) return <span className="text-slate-400">Not provided</span>;
  return <>
    <button ref={buttonRef} type="button" onClick={toggle} aria-expanded={open} aria-label={`Contact ${name} on ${phone}`} className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800 hover:underline">{phone}<span className="text-[10px] text-slate-400" aria-hidden="true">▾</span></button>
    {open && createPortal(<div ref={menuRef} role="menu" aria-label={`Contact options for ${name}`} style={{ left: position.left, top: position.top }} className="fixed z-[100] flex gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
      <a href={`tel:${String(phone).replace(/[^+\d]/g, "")}`} onClick={() => setOpen(false)} role="menuitem" aria-label={`Call ${name}`} title="Call" className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-50 text-indigo-700 transition hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-300"><PhoneIcon /></a>
      <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} role="menuitem" aria-label={`WhatsApp ${name}`} title="WhatsApp" className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-300"><WhatsAppIcon /></a>
    </div>, document.body)}
  </>;
};

export default ContactActionMenu;
