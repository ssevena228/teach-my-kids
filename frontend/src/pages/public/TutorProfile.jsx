import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, getApiError } from "../../services/api.js";
import { imageUrl } from "../../constants/homepage.js";

const defaultSettings = { phone: "6387488141", whatsapp: "6387488141", averageResponse: "Usually responds during support hours" };

const Icon = ({ name, className = "h-5 w-5" }) => {
  const paths = {
    phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1z" />,
    whatsapp: <><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.5-5a8.5 8.5 0 1 1 16.5-4z" /><path d="M9 8.5c.5 3 2 4.5 5 5" /></>,
    book: <><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z" /><path d="M12 6v14" /></>,
    pin: <><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    medal: <><circle cx="12" cy="8" r="5" /><path d="m8 12-2 9 4-2 2 2 2-2 4 2-2-9" /></>,
    shield: <><path d="m12 3 8 3v6c0 4-8 9-8 9s-8-5-8-9V6l8-3Z" /><path d="m8 11 3 3 5-5" /></>,
  };
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
};

const Tick = () => <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-black text-indigo-600">✓</span>;

const TutorPortrait = ({ profile }) => {
  const [failed, setFailed] = useState(false);
  const initials = profile.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <div className="relative shrink-0">
    <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-br from-indigo-200 via-white to-violet-200 opacity-90 blur-[1px]" aria-hidden="true" />
    <div className="relative grid h-36 w-36 place-items-center overflow-hidden rounded-[1.75rem] border-[5px] border-white bg-gradient-to-br from-indigo-50 to-violet-100 text-4xl font-black text-indigo-600 shadow-[0_18px_38px_-14px_rgba(30,27,75,.55)] ring-1 ring-slate-900/5 sm:h-44 sm:w-44">
      {profile.imageUrl && !failed ? <img src={imageUrl(profile.imageUrl)} alt={profile.name} className="h-full w-full object-cover object-center transition duration-500 hover:scale-105" onError={() => setFailed(true)} /> : initials}
    </div>
    <span className={`absolute -bottom-2 -right-2 grid h-10 w-10 place-items-center rounded-full border-4 border-white text-sm font-black text-white shadow-lg ${profile.verified ? "bg-emerald-500" : "bg-indigo-500"}`} title={profile.verified ? "Verified tutor" : "Featured tutor"} aria-label={profile.verified ? "Verified tutor" : "Featured tutor"}>{profile.verified ? "✓" : "★"}</span>
  </div>;
};

const ContactCard = ({ profile, settings }) => {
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
      <h2 className="mt-6 text-3xl font-black leading-tight tracking-tight text-slate-950">Interested in learning with {profile.name.split(" ")[0]}?</h2>
      <p className="mt-3 text-sm leading-7 text-slate-500">Share the student&apos;s requirements once. Our team will check the tutor&apos;s schedule and help with the next step.</p>

      <div className="mt-6 space-y-4">
        {["Tutor preference added automatically", primarySubject ? `${primarySubject} pre-selected in the form` : "Choose the required subject", "Availability and fees confirmed by our team"].map((item) => <div key={item} className="flex items-center gap-3 text-sm font-semibold text-slate-700"><Tick />{item}</div>)}
      </div>

      <Link to={`/contact?${params.toString()}`} className="mt-8 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:from-indigo-700 hover:to-violet-700">Contact Us for This Tutor <span aria-hidden="true">↗</span></Link>

      {(phone || whatsapp) && <>
        <div className="my-6 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[.14em] text-slate-400"><span className="h-px flex-1 bg-slate-200" />Or contact now<span className="h-px flex-1 bg-slate-200" /></div>
        <div className="grid grid-cols-2 gap-3">
          {phone && <a href={`tel:${phone}`} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-sm font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100"><Icon name="phone" />Call now</a>}
          {whatsapp && <a href={`https://wa.me/${whatsapp}?text=${whatsappMessage}`} target="_blank" rel="noreferrer" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-sm font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"><Icon name="whatsapp" />WhatsApp</a>}
        </div>
      </>}
      <p className="mt-5 text-center text-xs text-slate-400">{settings.averageResponse || defaultSettings.averageResponse}</p>
    </div>
  </aside>;
};

export default function TutorProfile() {
  const { tutorId } = useParams();
  const [result, setResult] = useState(null);
  const [settings, setSettings] = useState(defaultSettings);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.allSettled([api.get("/featured-profiles"), api.get("/site-settings")]).then(([profilesResult, settingsResult]) => {
      if (!active) return;
      if (profilesResult.status === "fulfilled") {
        const profiles = [...(profilesResult.value.data.teachers || []), ...(profilesResult.value.data.specialists || [])];
        setResult({ id: tutorId, tutor: profiles.find((profile) => profile._id === tutorId) });
      } else {
        setError(getApiError(profilesResult.reason, "Unable to load tutor profile."));
      }
      if (settingsResult.status === "fulfilled" && settingsResult.value.data?.settings) setSettings(settingsResult.value.data.settings);
    });
    return () => { active = false; };
  }, [tutorId]);

  const profile = result?.id === tutorId ? result.tutor : null;

  return <section className="min-h-[70vh] bg-[radial-gradient(circle_at_top_left,#eef2ff,transparent_34%),linear-gradient(to_bottom,#fafaff,#f8fafc)] px-4 py-8 sm:px-6 sm:py-12">
    <div className="mx-auto max-w-6xl">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 transition hover:text-indigo-800">← Back to homepage</Link>

      {error ? <p role="alert" className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : !result || result.id !== tutorId ? <p className="mt-8 text-sm text-slate-500">Loading tutor profile…</p> : !profile ? <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8"><h1 className="text-2xl font-bold text-slate-950">Tutor profile unavailable</h1><p className="mt-3 text-slate-500">This tutor profile is not currently available.</p><Link to="/contact?role=student" className="gw-button mt-6">Contact us for a suitable tutor ↗</Link></div> : <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1.12fr)_minmax(360px,.88fr)]">
        <article className="overflow-hidden rounded-[2rem] bg-white shadow-[0_24px_70px_-34px_rgba(30,41,59,.35)] ring-1 ring-slate-200">
          <div className="relative h-40 overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-600 sm:h-52">
            <div className="absolute -right-10 -top-24 h-72 w-72 rounded-full border-[36px] border-white/10" />
            <div className="absolute right-40 top-20 h-28 w-28 rounded-full border border-white/15" />
            <p className="absolute left-6 top-6 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-indigo-100 sm:left-8"><Icon name="book" className="h-4 w-4" /> Featured tutor profile</p>
          </div>

          <div className="px-6 pb-7 sm:px-8 sm:pb-9">
            <div className="-mt-16 flex flex-wrap items-end justify-between gap-5 sm:-mt-24">
              <TutorPortrait profile={profile} />
              <span className={`mb-1 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold sm:mb-3 ${profile.verified ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-indigo-100 bg-indigo-50 text-indigo-700"}`}><Icon name={profile.verified ? "shield" : "book"} className="h-4 w-4" />{profile.verified ? "Verified tutor" : "Featured teacher"}</span>
            </div>

            <h1 className="mt-7 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">{profile.name}</h1>
            <p className="mt-2 text-base text-slate-500">{profile.qualification}</p>
            {profile.experience !== undefined && profile.experience !== null && <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800"><Icon name="medal" className="h-4 w-4" />{profile.experience} {Number(profile.experience) === 1 ? "year" : "years"} of teaching experience</p>}

            <div className="mt-8 grid gap-5 border-t border-slate-100 pt-7 sm:grid-cols-2">
              <section><p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[.15em] text-slate-400"><Icon name="book" className="h-4 w-4" />Subjects taught</p><div className="mt-3 flex flex-wrap gap-2">{(profile.subjects || []).map((subject) => <span key={subject} className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">{subject}</span>)}</div></section>
              <section><p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[.15em] text-slate-400"><Icon name="pin" className="h-4 w-4" />Teaching locations</p><p className="mt-3 text-sm leading-7 text-slate-600">{profile.locations?.length ? profile.locations.join(" · ") : "Contact us to confirm available locations."}</p></section>
            </div>

            {profile.description && <section className="mt-7 rounded-2xl border border-slate-100 bg-slate-50/80 p-5 sm:p-6"><h2 className="font-bold text-slate-950">About the tutor</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{profile.description}</p></section>}

            <div className="mt-7 flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm leading-6 text-slate-600"><Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" /><p>Availability, fees and lesson arrangements are confirmed with our team before booking.</p></div>
          </div>
        </article>

        <ContactCard profile={profile} settings={settings} />
      </div>}
    </div>
  </section>;
}
