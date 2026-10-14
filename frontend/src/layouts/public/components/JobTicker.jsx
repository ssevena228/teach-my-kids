import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listPublicVacancies } from "../../../features/careers/api.js";

const BriefcaseIcon = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></svg>;

const JobItems = ({ vacancies, duplicate = false }) => <div className="flex shrink-0 items-center gap-3 pr-3" aria-hidden={duplicate || undefined}>
  {vacancies.map((vacancy) => <div key={`${duplicate ? "copy-" : ""}${vacancy._id}`} className="flex shrink-0 items-center gap-3">
    <Link to="/career" tabIndex={duplicate ? -1 : undefined} className="group flex max-w-[18rem] items-center gap-2 rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-cyan-300/40 hover:bg-cyan-400/10 hover:text-white sm:max-w-[28rem]">
      <span className="rounded-full bg-cyan-400 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-cyan-950">New</span>
      <span className="truncate">{vacancy.title}</span>
      <span className="hidden shrink-0 text-slate-400 sm:inline">— {vacancy.location || "Flexible location"}</span>
    </Link>
    <span className="h-1 w-1 rounded-full bg-slate-500" aria-hidden="true" />
  </div>)}
</div>;

const JobTicker = () => {
  const [vacancies, setVacancies] = useState([]);

  useEffect(() => {
    let active = true;
    listPublicVacancies()
      .then(({ data }) => { if (active) setVacancies(data.vacancies || []); })
      .catch(() => { if (active) setVacancies([]); });
    return () => { active = false; };
  }, []);

  if (!vacancies.length) return null;

  const duration = `${Math.max(20, vacancies.length * 9)}s`;

  return <section className="sticky top-20 z-40 border-b border-cyan-300/10 bg-[#071d43] text-white shadow-sm" aria-label="Available jobs">
    <div className="mx-auto flex h-12 max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
      <div className="flex shrink-0 items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-400/10 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wide text-cyan-300 sm:px-3">
        <span className="relative h-2 w-2 rounded-full bg-cyan-300"><span className="absolute inset-0 animate-ping rounded-full bg-cyan-300 opacity-60" /></span>
        <span className="hidden sm:inline">Live jobs</span><span className="sm:hidden">Jobs</span>
      </div>

      <div className="gw-jobs-ticker min-w-0 flex-1 overflow-hidden" role="marquee" aria-live="off">
        <div className="gw-jobs-ticker-track flex w-max items-center" style={{ "--jobs-duration": duration }}>
          <JobItems vacancies={vacancies} />
          <JobItems vacancies={vacancies} duplicate />
        </div>
      </div>

      <Link to="/career" className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-cyan-500 px-3 text-[10px] font-bold text-white shadow-sm transition hover:bg-cyan-400 focus:outline-none focus:ring-4 focus:ring-cyan-300/30 sm:px-4 sm:text-xs">
        <BriefcaseIcon /><span className="hidden sm:inline">View all jobs</span><span className="sm:hidden">All jobs</span><span aria-hidden="true">›</span>
      </Link>
    </div>
  </section>;
};

export default JobTicker;
