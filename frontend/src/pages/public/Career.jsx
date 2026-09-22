import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api.js";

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
    api
      .get("/vacancies/public")
      .then(({ data }) => setVacancies(data.vacancies || []))
      .catch(() => setVacancies([]));
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="overflow-hidden rounded-[30px] border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-indigo-50 shadow-[0_30px_80px_-30px_rgba(124,58,237,0.25)]">
        <div className="grid gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1.2fr_0.8fr] lg:px-12 lg:py-12">
          <div>
            <span className="inline-flex rounded-full border border-violet-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-violet-600">
              Join our team
            </span>
            <h1 className="mt-5 text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">
              Build a rewarding <span className="text-violet-700">teaching career</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
              We are looking for passionate educators who can inspire students, create confident learners, and grow with a trusted tuition platform.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/contact?role=teacher" className="inline-flex items-center justify-center rounded-full bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700">
                Apply as tutor
              </Link>
              <a href="tel:6387488141" className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:text-violet-700">
                Call now
              </a>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {benefits.map((item) => (
                <div key={item} className="flex items-start gap-3 rounded-2xl border border-violet-100 bg-white/80 px-4 py-3 text-sm font-medium text-slate-700">
                  <span className="mt-0.5 grid h-6 w-6 place-items-center rounded-full bg-violet-100 text-xs text-violet-700">✓</span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[26px] bg-slate-900 p-6 text-white shadow-xl shadow-slate-300/40">
            <div className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-300">Why teach with us</div>
            <div className="mt-6 space-y-4">
              {roles.map((role) => (
                <div key={role.title} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="text-lg font-semibold text-white">{role.title}</div>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{role.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <div className="mb-6 flex items-center justify-between gap-3">
          <h2 className="text-2xl font-black tracking-tight text-slate-900">Open positions</h2>
          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-violet-700">
            {vacancies.length} active
          </span>
        </div>

        {vacancies.length ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {vacancies.map((vacancy) => (
              <article key={vacancy._id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{vacancy.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{vacancy.department || "General"} · {vacancy.location || "Remote"}</p>
                  </div>
                  <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">{vacancy.type || "Full-time"}</span>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-600">{vacancy.excerpt || vacancy.description}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {vacancy.skills?.map((skill) => (
                    <span key={skill} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <span><i className="fas fa-clock mr-2 text-violet-600" />{vacancy.experience || "0+ years"}</span>
                  <Link to="/contact?role=teacher" className="font-semibold text-violet-700 hover:text-violet-800">Apply now</Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-500">
            No vacancies are available right now. Please check back later.
          </div>
        )}
      </div>
    </section>
  );
};

export default Career;
