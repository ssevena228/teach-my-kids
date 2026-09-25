import { Link } from "react-router-dom";

const ActionIcon = ({ type }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">{type === "phone" ? <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1z" /> : <><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.5-5a8.5 8.5 0 1 1 16.5-4z" /><path d="M9 8.5c.5 3 2 4.5 5 5" /></>}</svg>;

const HomeEnquiryCard = ({ contact }) => {
  const phone = String(contact.phone || "").replace(/[^+\d]/g, "");
  const whatsappDigits = String(contact.whatsapp || "").replace(/\D/g, "");
  const whatsapp = whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits;
  return <aside id="enquiry" className="relative scroll-mt-28 overflow-hidden rounded-[2rem] border border-white bg-white p-6 shadow-[0_30px_90px_-25px_rgba(67,56,202,.35)] sm:p-8">
    <div className="absolute -right-14 -top-16 h-40 w-40 rounded-full bg-indigo-100/70" aria-hidden="true" />
    <div className="relative">
      <div className="flex items-center justify-between gap-3"><span className="gw-eyebrow">PERSONAL TUTOR SUPPORT</span><span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">We call you back</span></div>
      <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Let&apos;s find the right tutor.</h2>
      <p className="mt-3 max-w-md text-sm leading-7 text-slate-600">Share the student&apos;s learning needs once. Our team will review the details and help with the next step.</p>
      <div className="mt-6 space-y-3">{["One clear student enquiry form", "Home tuition and online options", "Support from enquiry to tutor matching"].map((item) => <div key={item} className="flex items-center gap-3 text-sm font-medium text-slate-700"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-600">✓</span>{item}</div>)}</div>
      <Link to="/contact?role=student" className="gw-button mt-7 w-full">Fill Student Enquiry Form <span aria-hidden="true">↗</span></Link>
      <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500"><span className="h-px flex-1 bg-slate-200" />or contact now<span className="h-px flex-1 bg-slate-200" /></div>
      <div className="grid grid-cols-2 gap-3">
        <a href={phone ? `tel:${phone}` : "/contact"} className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 text-sm font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100"><ActionIcon type="phone" />Call now</a>
        <a href={whatsapp ? `https://wa.me/${whatsapp}` : "/contact"} target={whatsapp ? "_blank" : undefined} rel={whatsapp ? "noreferrer" : undefined} className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"><ActionIcon type="whatsapp" />WhatsApp</a>
      </div>
      <p className="mt-4 text-center text-xs text-slate-500">Usually responds during support hours</p>
    </div>
  </aside>;
};

export default HomeEnquiryCard;
