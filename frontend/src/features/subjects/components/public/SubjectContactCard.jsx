import { Link } from "react-router-dom";

const TickIcon = () => (
  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
    <path d="m4 10.5 3.5 3.5L16 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PhoneIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1z" /></svg>;
const WhatsAppIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.5-5a8.5 8.5 0 1 1 16.5-4z" /><path d="M9 8.5c.5 3 2 4.5 5 5" /></svg>;

const SubjectContactCard = ({ subject, settings }) => {
  const phone = String(settings.phone || "").replace(/\D/g, "");
  const whatsappDigits = String(settings.whatsapp || "").replace(/\D/g, "");
  const whatsapp = whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits;
  const subjectQuery = encodeURIComponent(subject);

  return <aside className="relative overflow-hidden rounded-[2rem] bg-white p-6 text-slate-900 shadow-[0_30px_100px_-35px_rgba(139,92,246,.8)] sm:p-8">
    <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-indigo-50" />
    <div className="relative">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-black uppercase tracking-[.18em] text-indigo-600">Personal tutor support</span>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">We call you back</span>
      </div>
      <h2 className="mt-5 text-xl font-extrabold leading-snug tracking-tight text-slate-950 sm:mt-6 sm:text-2xl">Let&apos;s find the right {subject} tutor.</h2>
      <p className="mt-3 text-sm leading-6 text-slate-600 sm:leading-7">Choose whether you are looking for a tutor or want to teach. We&apos;ll open the right form with {subject} already selected.</p>

      <ul className="mt-6 space-y-4">
        {["One clear enquiry form", "Home tuition and online options", "Support from enquiry to tutor matching"].map((item) => <li key={item} className="flex items-center gap-3 text-xs font-semibold leading-5 text-slate-700 sm:text-sm"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-50 text-indigo-600"><TickIcon /></span>{item}</li>)}
      </ul>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link to={`/contact?role=student&subject=${subjectQuery}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700">I&apos;m a Student <span aria-hidden="true">↗</span></Link>
        <Link to={`/contact?role=teacher&subject=${subjectQuery}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100">I&apos;m a Teacher <span aria-hidden="true">↗</span></Link>
      </div>

      {(phone || whatsapp) && <>
        <div className="my-7 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[.14em] text-slate-500"><span className="h-px flex-1 bg-slate-200" />Or contact now<span className="h-px flex-1 bg-slate-200" /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          {phone && <a href={`tel:${phone}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50"><PhoneIcon />Call now</a>}
          {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100"><WhatsAppIcon />WhatsApp</a>}
        </div>
      </>}
      <p className="mt-5 text-center text-xs text-slate-500">Usually responds during support hours</p>
    </div>
  </aside>;
};

export default SubjectContactCard;
