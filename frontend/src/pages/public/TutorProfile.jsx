import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getApiError } from "../../services/api.js";
import { getFeaturedProfiles } from "../../features/featured-profiles/api.js";
import { getSiteSettings } from "../../features/site-settings/api.js";

const defaultSettings = { phone: "6387488141", whatsapp: "6387488141", averageResponse: "Usually responds during support hours" };

import TutorProfileIcon from "../../features/tutors/components/public/TutorProfileIcon.jsx";
import TutorPortrait from "../../features/tutors/components/public/TutorPortrait.jsx";
import TutorContactCard from "../../features/tutors/components/public/TutorContactCard.jsx";

export default function TutorProfile() {
  const { tutorId } = useParams();
  const [result, setResult] = useState(null);
  const [settings, setSettings] = useState(defaultSettings);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.allSettled([getFeaturedProfiles(), getSiteSettings()]).then(([profilesResult, settingsResult]) => {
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

      {error ? <p role="alert" className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : !result || result.id !== tutorId ? <p className="mt-8 text-sm text-slate-600">Loading tutor profile…</p> : !profile ? <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"><h1 className="text-xl font-bold text-slate-950 sm:text-2xl">Tutor profile unavailable</h1><p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">This tutor profile is not currently available.</p><Link to="/contact?role=student" className="gw-button mt-6">Contact us for a suitable tutor ↗</Link></div> : <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1.12fr)_minmax(360px,.88fr)]">
        <article className="overflow-hidden rounded-[2rem] bg-white shadow-[0_24px_70px_-34px_rgba(30,41,59,.35)] ring-1 ring-slate-200">
          <div className="relative h-40 overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-600 sm:h-52">
            <div className="absolute -right-10 -top-24 h-72 w-72 rounded-full border-[36px] border-white/10" />
            <div className="absolute right-40 top-20 h-28 w-28 rounded-full border border-white/15" />
            <p className="absolute left-6 top-6 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-indigo-100 sm:left-8"><TutorProfileIcon name="book" className="h-4 w-4" /> Featured tutor profile</p>
          </div>

          <div className="px-6 pb-7 sm:px-8 sm:pb-9">
            <div className="-mt-16 flex flex-wrap items-end justify-between gap-5 sm:-mt-24">
              <TutorPortrait profile={profile} />
              <span className={`mb-1 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold sm:mb-3 ${profile.verified ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-indigo-100 bg-indigo-50 text-indigo-700"}`}><TutorProfileIcon name={profile.verified ? "shield" : "book"} className="h-4 w-4" />{profile.verified ? "Verified tutor" : "Featured teacher"}</span>
            </div>

            <h1 className="mt-6 text-2xl font-extrabold leading-tight tracking-tight text-slate-950 sm:mt-7 sm:text-3xl">{profile.name}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">{profile.qualification}</p>
            {profile.experience !== undefined && profile.experience !== null && <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800"><TutorProfileIcon name="medal" className="h-4 w-4" />{profile.experience} {Number(profile.experience) === 1 ? "year" : "years"} of teaching experience</p>}

            <div className="mt-8 grid gap-5 border-t border-slate-100 pt-7 sm:grid-cols-2">
              <section><p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[.15em] text-slate-500"><TutorProfileIcon name="book" className="h-4 w-4" />Subjects taught</p><div className="mt-3 flex flex-wrap gap-2">{(profile.subjects || []).map((subject) => <span key={subject} className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">{subject}</span>)}</div></section>
              <section><p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[.15em] text-slate-500"><TutorProfileIcon name="pin" className="h-4 w-4" />Teaching locations</p><p className="mt-3 text-sm leading-7 text-slate-600">{profile.locations?.length ? profile.locations.join(" · ") : "Contact us to confirm available locations."}</p></section>
            </div>

            {profile.description && <section className="mt-7 rounded-2xl border border-slate-100 bg-slate-50/80 p-5 sm:p-6"><h2 className="text-sm font-bold text-slate-950 sm:text-base">About the tutor</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600 sm:leading-7">{profile.description}</p></section>}

            <div className="mt-7 flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm leading-6 text-slate-600"><TutorProfileIcon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" /><p>Availability, fees and lesson arrangements are confirmed with our team before booking.</p></div>
          </div>
        </article>

        <TutorContactCard profile={profile} settings={settings} />
      </div>}
    </div>
  </section>;
}
