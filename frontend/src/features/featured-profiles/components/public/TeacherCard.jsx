import { Link } from "react-router-dom";
import TeacherPhotoStack from "../../../tutors/components/public/TeacherPhotoStack.jsx";
import ProfileIcon from "./ProfileIcon.jsx";

const tiltTeacherCard = (event) => {
  if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const rotateX = ((event.clientY - bounds.top) / bounds.height - 0.5) * -6;
  const rotateY = ((event.clientX - bounds.left) / bounds.width - 0.5) * 6;
  card.style.setProperty("--teacher-rotate-x", `${rotateX.toFixed(2)}deg`);
  card.style.setProperty("--teacher-rotate-y", `${rotateY.toFixed(2)}deg`);
};

const resetTeacherCardTilt = (event) => {
  event.currentTarget.style.setProperty("--teacher-rotate-x", "0deg");
  event.currentTarget.style.setProperty("--teacher-rotate-y", "0deg");
};

export default function TeacherCard({ profile }) {
  const experience = profile.experience;
  const hasExperience = experience !== undefined && experience !== null && experience !== "";
  return <article onPointerMove={tiltTeacherCard} onPointerLeave={resetTeacherCardTilt} className="gw-profile-effect gw-teacher-card group flex h-full min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-[0_8px_30px_-20px_rgba(30,27,75,.3)] hover:border-indigo-200 hover:shadow-[0_18px_45px_-20px_rgba(79,70,229,.25)]">
    <div className="relative h-28 overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-600 px-6 pt-5">
      <div aria-hidden="true" className="absolute -right-8 -top-16 h-48 w-48 rounded-full border-[24px] border-white/10" />
      <div aria-hidden="true" className="absolute right-16 top-14 h-24 w-24 rounded-full border border-white/15" />
      <p className="relative flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-indigo-100"><ProfileIcon name="book" /> Featured teacher</p>
    </div>

    <div className="flex flex-1 flex-col px-6 pb-6">
      <div className="flex items-end justify-between gap-3">
        <TeacherPhotoStack profile={profile} />
        {profile.verified && <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700"><ProfileIcon name="check" className="h-3.5 w-3.5" /> Verified</span>}
      </div>
      <h3 className="mt-5 break-words text-xl font-extrabold tracking-tight text-slate-950">{profile.name}</h3>
      <p className="mt-1.5 break-words text-sm leading-6 text-slate-500">{profile.qualification}</p>
      {hasExperience && <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-indigo-700"><ProfileIcon name="medal" />{experience} {Number(experience) === 1 ? "year" : "years"} experience</p>}

      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Subjects taught</p>
        <div className="mt-2.5 flex flex-wrap gap-2">{(profile.subjects || []).map((subject, index) => <span key={`${subject}-${index}`} className="max-w-full break-words rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-indigo-700">{subject}</span>)}</div>
      </div>
      <div className="mb-6 mt-4 flex items-start gap-2 text-xs leading-6 text-slate-500"><ProfileIcon name="pin" className="mt-1 h-4 w-4 shrink-0 text-slate-400" /><p className="min-w-0 break-words">{profile.locations?.length ? profile.locations.join(" · ") : "Contact us for teaching locations"}</p></div>
      <Link to={`/tutors/${profile._id}`} aria-label={`View profile of ${profile.name}`} className="mt-auto flex min-h-11 items-center justify-between rounded-xl bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-700 transition group-hover:bg-indigo-600 group-hover:text-white hover:bg-indigo-600 hover:text-white">View Profile<ProfileIcon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" /></Link>
    </div>
  </article>;
}
