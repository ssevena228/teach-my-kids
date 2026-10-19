import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listPublicVacancies } from "../../features/careers/api.js";
import { useSiteSettings } from "../../features/site-settings/hooks/useSiteSettings.js";

const benefits = [
  "Flexible teaching hours",
  "Competitive hourly rates",
  "Supportive academic community",
  "Growth opportunities for experienced tutors",
];

const roles = [
  { title: "Home Tutor", description: "Teach students in-person across local areas with a flexible schedule." },
  { title: "Subject Expert", description: "Guide school and competitive exam students in your chosen subjects." },
  { title: "Academic Mentor", description: "Support students with concept-building, doubt-solving, and exam strategy." },
];

const JobIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></svg>;

const Career = () => {
  const siteSettings = useSiteSettings();
  const callNumber = String(siteSettings.phone || "").replace(/\D/g, "");
  const [vacancies, setVacancies] = useState([]);

  useEffect(() => {
    let active = true;
    listPublicVacancies()
      .then(({ data }) => { if (active) setVacancies(data.vacancies || []); })
      .catch(() => { if (active) setVacancies([]); });
    return () => { active = false; };
  }, []);

  return (
    <main className="min-h-[70vh] bg-[#f7f7fb]">
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-12 lg:pt-16">
        <div className="overflow-hidden rounded-[30px] border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-indigo-50 shadow-[0_30px_80px_-30px_rgba(124,58,237,.25)]">
          <div className="grid gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1.2fr_.8fr] lg:px-12 lg:py-12">
            <div>
              <span className="inline-flex rounded-full border border-violet-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[.18em] text-violet-600">Join our team</span>
              <h1 className="mt-5 text-3xl font-black leading-[1.12] tracking-[-.045em] text-slate-900 sm:text-4xl md:text-5xl">Build a rewarding <span className="text-violet-700">teaching career</span></h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">We are looking for passionate educators who can inspire students, create confident learners, and grow with a trusted tuition platform.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/contact?role=teacher" className="inline-flex items-center justify-center rounded-full bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700">Apply as tutor</Link>
                <a href={`tel:${callNumber}`} className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:text-violet-700">Call now</a>
              </div>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {benefits.map((item) => <div key={item} className="flex items-start gap-3 rounded-2xl border border-violet-100 bg-white/80 px-4 py-3 text-xs font-medium text-slate-700 sm:text-sm"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-violet-100 text-xs text-violet-700">✓</span><span>{item}</span></div>)}
              </div>
            </div>
            <div className="rounded-[26px] bg-slate-900 p-6 text-white shadow-xl shadow-slate-300/40">
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-violet-300 sm:text-sm">Why teach with us</p>
              <div className="mt-6 space-y-4">
                {roles.map((role) => <article key={role.title} className="rounded-2xl border border-white/10 bg-white/5 p-4"><h2 className="text-base font-semibold text-white sm:text-lg">{role.title}</h2><p className="mt-2 text-xs leading-5 text-slate-200 sm:text-sm sm:leading-6">{role.description}</p></article>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 sm:pb-14 lg:px-10 lg:pb-20 lg:pt-12">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 sm:mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-violet-600">Join {siteSettings.brandName || "our team"}</p>
            <h2 className="mt-2 text-[1.2rem] font-extrabold leading-[1.25] tracking-[-.035em] text-slate-950 sm:text-3xl lg:text-4xl">Open positions</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Explore current opportunities and apply for a role that matches your experience and interests.</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-100/70 px-4 py-2 text-xs font-bold uppercase tracking-[.12em] text-violet-700">
            <span className="relative h-2 w-2 rounded-full bg-violet-600" aria-hidden="true"><span className="absolute inset-0 animate-ping rounded-full bg-violet-600 opacity-60" /></span>
            {vacancies.length} active
          </span>
        </header>

        {vacancies.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {vacancies.map((vacancy) => (
              <article key={vacancy._id} className="group relative flex min-h-64 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_12px_35px_-28px_rgba(15,23,42,.45)] transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-[0_24px_55px_-30px_rgba(109,40,217,.35)] sm:p-6">
                <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-violet-600 to-indigo-500 transition-transform duration-300 group-hover:scale-x-100" aria-hidden="true" />
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100"><JobIcon /></span>
                    <div className="min-w-0"><h3 className="truncate text-base font-extrabold tracking-tight text-slate-950 sm:text-lg">{vacancy.title}</h3><p className="mt-1 text-xs font-medium text-slate-500">{vacancy.department || "General"} · {vacancy.location || "Remote"}</p></div>
                  </div>
                  <span className="shrink-0 rounded-full bg-violet-100 px-2.5 py-1 text-[10px] font-bold text-violet-700">{vacancy.type || "Full-time"}</span>
                </div>

                <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-600">{vacancy.excerpt || vacancy.description}</p>

                <div className="mt-4 flex min-h-7 flex-wrap content-start gap-1.5">
                  {(vacancy.skills || []).slice(0, 4).map((skill) => <span key={skill} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-600 transition group-hover:border-violet-200 group-hover:bg-violet-50 group-hover:text-violet-700">{skill}</span>)}
                  {(vacancy.skills || []).length > 4 && <span className="px-1.5 py-1 text-[10px] font-bold text-slate-400">+{vacancy.skills.length - 4} more</span>}
                </div>

                <div className="mt-auto flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
                  <div><span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Experience</span><strong className="mt-0.5 block text-xs text-slate-700">{vacancy.experience || "0+ years"}</strong></div>
                  <Link to="/contact?role=teacher" className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-violet-200 transition hover:bg-violet-700 hover:shadow-md">Apply now <span className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span></Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-lg font-bold text-slate-900">No open positions right now</h3>
            <p className="mt-2 text-xs leading-5 text-slate-600 sm:text-sm">Please check back later for new teaching and team opportunities.</p>
            <Link to="/contact?role=teacher" className="mt-5 inline-flex rounded-full border border-violet-200 px-5 py-2.5 text-xs font-bold text-violet-700 transition hover:bg-violet-600 hover:text-white sm:text-sm">Share your profile</Link>
          </div>
        )}
      </section>
    </main>
  );
};

export default Career;
