import { useState } from "react";
import { Link } from "react-router-dom";
import { imageUrl } from "../../constants/homepage.js";

function Icon({ name, className = "h-4 w-4" }) {
  const paths = {
    book: <><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z" /><path d="M12 6v14" /></>,
    pin: <><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    medal: <><circle cx="12" cy="8" r="5" /><path d="m8 12-2 9 6-3 6 3-2-9" /></>,
    check: <><path d="m12 3 8 3v6c0 4-8 9-8 9s-8-5-8-9V6l8-3Z" /><path d="m8 11 3 3 5-5" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{paths[name]}</svg>;
}

function Portrait({ name = "", src, student = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <div className={`relative -mt-12 grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-[1.4rem] border-4 border-white shadow-md sm:h-28 sm:w-28 ${student ? "bg-amber-50 text-amber-700" : "bg-indigo-50 text-indigo-600"}`}>
    {src && failedSrc !== src ? <img src={imageUrl(src)} alt={name} loading="lazy" decoding="async" className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-110" onError={() => setFailedSrc(src)} /> : <span aria-label={`${name} profile`} className="text-3xl font-extrabold tracking-tight">{initials || (student ? "S" : "T")}</span>}
  </div>;
}

export function TeacherCard({ profile }) {
  const experience = profile.experience;
  const hasExperience = experience !== undefined && experience !== null && experience !== "";
  return <article className="gw-profile-effect group flex h-full min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-[0_8px_30px_-20px_rgba(30,27,75,.3)] transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-[0_18px_45px_-20px_rgba(79,70,229,.25)]">
    <div className="relative h-28 overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-600 px-6 pt-5">
      <div aria-hidden="true" className="absolute -right-8 -top-16 h-48 w-48 rounded-full border-[24px] border-white/10" />
      <div aria-hidden="true" className="absolute right-16 top-14 h-24 w-24 rounded-full border border-white/15" />
      <p className="relative flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-indigo-100"><Icon name="book" /> Featured teacher</p>
    </div>

    <div className="flex flex-1 flex-col px-6 pb-6">
      <div className="flex items-end justify-between gap-3">
        <Portrait name={profile.name} src={profile.imageUrl} />
        {profile.verified && <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700"><Icon name="check" className="h-3.5 w-3.5" /> Verified</span>}
      </div>
      <h3 className="mt-5 break-words text-xl font-extrabold tracking-tight text-slate-950">{profile.name}</h3>
      <p className="mt-1.5 break-words text-sm leading-6 text-slate-500">{profile.qualification}</p>
      {hasExperience && <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-indigo-700"><Icon name="medal" />{experience} {Number(experience) === 1 ? "year" : "years"} experience</p>}

      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Subjects taught</p>
        <div className="mt-2.5 flex flex-wrap gap-2">{(profile.subjects || []).map((subject, index) => <span key={`${subject}-${index}`} className="max-w-full break-words rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-indigo-700">{subject}</span>)}</div>
      </div>
      <div className="mb-6 mt-4 flex items-start gap-2 text-xs leading-6 text-slate-500"><Icon name="pin" className="mt-1 h-4 w-4 shrink-0 text-slate-400" /><p className="min-w-0 break-words">{profile.locations?.length ? profile.locations.join(" · ") : "Contact us for teaching locations"}</p></div>
      <Link to={`/tutors/${profile._id}`} aria-label={`View profile of ${profile.name}`} className="mt-auto flex min-h-11 items-center justify-between rounded-xl bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-700 transition group-hover:bg-indigo-600 group-hover:text-white hover:bg-indigo-600 hover:text-white">View Profile<Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" /></Link>
    </div>
  </article>;
}

export function StudentCard({ student }) {
  const grade = String(student.classGrade || "").trim();
  const gradeLabel = /^\d{1,2}$/.test(grade) ? `Class ${grade}` : grade;
  return <article className="gw-profile-effect group flex h-full min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-amber-200/70 bg-white shadow-[0_8px_30px_-20px_rgba(120,53,15,.22)] transition duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-[0_18px_45px_-20px_rgba(180,83,9,.2)]">
    <div className="relative h-28 overflow-hidden bg-gradient-to-br from-[#fff0cc] via-amber-100 to-orange-100 px-6 pt-5">
      <div aria-hidden="true" className="absolute -right-6 -top-12 h-44 w-44 rounded-full border-[22px] border-white/40" />
      <Icon name="medal" className="absolute right-7 top-8 h-14 w-14 -rotate-12 text-amber-600/25" />
      <p className="relative flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-amber-800"><Icon name="medal" /> Student spotlight</p>
    </div>
    <div className="flex flex-1 flex-col px-6 pb-6">
      <div className="flex items-end justify-between gap-3">
        <Portrait name={student.name} src={student.imageUrl} student />
        {gradeLabel && <span className="mb-1 max-w-[50%] break-words rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800">{gradeLabel}</span>}
      </div>
      <h3 className="mt-5 break-words text-xl font-extrabold tracking-tight text-slate-950">{student.name}</h3>
      {student.school && <p className="mb-6 mt-2 flex items-start gap-2 text-sm leading-6 text-slate-500"><Icon name="book" className="mt-1 h-4 w-4 shrink-0 text-slate-400" /><span className="min-w-0 break-words">{student.school}</span></p>}
      <div className="relative mt-auto rounded-2xl border border-amber-100 bg-[#fffbf2] p-5">
        <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-amber-700"><Icon name="medal" /> Proud achievement</p>
        <p className="mt-3 break-words text-base font-semibold leading-7 text-slate-800">{student.achievement}</p>
      </div>
    </div>
  </article>;
}
