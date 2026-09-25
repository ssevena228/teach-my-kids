import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listPublicVacancies } from "../../features/careers/api.js";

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

const Career = () => {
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
                <a href="tel:6387488141" className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:text-violet-700">Call now</a>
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
            <p className="text-xs font-bold uppercase tracking-[.18em] text-violet-600">Join Grow Wing</p>
            <h2 className="mt-2 text-[1.2rem] font-extrabold leading-[1.25] tracking-[-.035em] text-slate-950 sm:text-3xl lg:text-4xl">Open positions</h2>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-100/70 px-4 py-2 text-xs font-bold uppercase tracking-[.12em] text-violet-700">
            <span className="relative h-2 w-2 rounded-full bg-violet-600" aria-hidden="true"><span className="absolute inset-0 animate-ping rounded-full bg-violet-600 opacity-60" /></span>
            {vacancies.length} active
          </span>
        </header>

        {vacancies.length ? (
          <div className="space-y-3.5">
            {vacancies.map((vacancy) => (
              <article key={vacancy._id} className="group relative flex flex-col items-stretch gap-5 overflow-hidden rounded-[20px] border border-slate-200/80 bg-white px-5 py-5 shadow-sm transition duration-300 hover:translate-x-1 hover:border-violet-200 hover:shadow-[0_20px_50px_rgba(108,59,255,.12)] md:flex-row md:items-center md:justify-between md:gap-6 md:px-7 md:py-6">
                <span className="absolute inset-y-0 left-0 w-[3px] origin-center scale-y-0 rounded-r-full bg-violet-600 transition-transform duration-300 group-hover:scale-y-100" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3"><h3 className="text-[17px] font-extrabold tracking-tight text-slate-950 sm:text-xl">{vacancy.title}</h3><span className="rounded-full bg-violet-100 px-3 py-1 text-[11px] font-bold text-violet-700">{vacancy.type || "Full-time"}</span></div>
                  <p className="mt-1.5 text-xs font-medium text-slate-600 sm:text-sm">{vacancy.department || "General"} · {vacancy.location || "Remote"}</p>
                  <p className="mt-2 max-w-3xl text-xs leading-5 text-slate-600 sm:text-sm sm:leading-6">{vacancy.excerpt || vacancy.description}</p>
                  {vacancy.skills?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{vacancy.skills.map((skill) => <span key={skill} className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition group-hover:border-violet-200 group-hover:bg-violet-50 group-hover:text-violet-700">{skill}</span>)}</div>}
                </div>
                <div className="flex w-full shrink-0 items-center justify-between gap-4 border-t border-slate-100 pt-4 md:w-auto md:min-w-40 md:flex-col md:items-end md:border-0 md:pt-0">
                  <span className="text-xs font-semibold text-slate-600">{vacancy.experience || "0+ years"}</span>
                  <Link to="/contact?role=teacher" className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-violet-200 px-5 py-2.5 text-xs font-bold text-violet-700 transition hover:border-violet-600 hover:bg-violet-600 hover:text-white hover:shadow-lg hover:shadow-violet-200 sm:text-sm">Apply now <span className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span></Link>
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
