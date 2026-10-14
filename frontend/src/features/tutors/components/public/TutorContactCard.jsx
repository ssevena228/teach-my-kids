import { Link } from "react-router-dom";
import TutorProfileIcon from "./TutorProfileIcon.jsx";

const Tick = () => <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-black text-indigo-600">✓</span>;

const TutorContactCard = ({ profile, settings }) => {
  const phone = String(settings.phone || "").replace(/\D/g, "");
  const whatsappDigits = String(settings.whatsapp || "").replace(/\D/g, "");
  const whatsapp = whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits;
  const primarySubject = profile.subjects?.[0] || "";
  const params = new URLSearchParams({ role: "student", tutorId: profile._id, tutorName: profile.name });
  if (primarySubject) params.set("subject", primarySubject);
  const whatsappMessage = encodeURIComponent(`Hi, I am interested in tuition with ${profile.name}. Please share availability.`);

  return <aside className="relative overflow-hidden rounded-[2rem] bg-white p-6 shadow-[0_28px_80px_-30px_rgba(79,70,229,.45)] ring-1 ring-indigo-100 sm:p-8 lg:sticky lg:top-28">
    <div className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-indigo-50" />
    <div className="relative">
      <div className="flex items-center justify-between gap-3"><span className="text-[11px] font-black uppercase tracking-[.18em] text-indigo-600">Contact this tutor</span><span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">Quick support</span></div>
      <h2 className="mt-5 text-xl font-extrabold leading-snug tracking-tight text-slate-950 sm:mt-6 sm:text-2xl">Interested in learning with {profile.name.split(" ")[0]}?</h2>
      <p className="mt-3 text-sm leading-6 text-slate-600 sm:leading-7">Share the student&apos;s requirements once. Our team will check the tutor&apos;s schedule and help with the next step.</p>

      <div className="mt-6 space-y-4">
        {["Tutor preference added automatically", primarySubject ? `${primarySubject} pre-selected in the form` : "Choose the required subject", "Availability and fees confirmed by our team"].map((item) => <div key={item} className="flex items-center gap-3 text-xs font-semibold leading-5 text-slate-700 sm:text-sm"><Tick />{item}</div>)}
      </div>

      <Link to={`/contact?${params.toString()}`} className="mt-8 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:from-indigo-700 hover:to-violet-700">Contact Us for This Tutor <span aria-hidden="true">↗</span></Link>

      {(phone || whatsapp) && <>
        <div className="my-6 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[.14em] text-slate-500"><span className="h-px flex-1 bg-slate-200" />Or contact now<span className="h-px flex-1 bg-slate-200" /></div>
        <div className="grid grid-cols-2 gap-3">
          {phone && <a href={`tel:${phone}`} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-sm font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100"><TutorProfileIcon name="phone" />Call now</a>}
          {whatsapp && <a href={`https://wa.me/${whatsapp}?text=${whatsappMessage}`} target="_blank" rel="noreferrer" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-sm font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"><TutorProfileIcon name="whatsapp" />WhatsApp</a>}
        </div>
      </>}
      <p className="mt-5 text-center text-xs text-slate-500">{settings.averageResponse || "Usually responds during support hours"}</p>
    </div>
  </aside>;
};

export default TutorContactCard;
