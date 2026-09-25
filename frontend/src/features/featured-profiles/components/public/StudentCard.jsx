import ProfileIcon from "./ProfileIcon.jsx";
import ProfilePortrait from "./ProfilePortrait.jsx";

export default function StudentCard({ student }) {
  const grade = String(student.classGrade || "").trim();
  const gradeLabel = /^\d{1,2}$/.test(grade) ? `Class ${grade}` : grade;
  return <article className="gw-profile-effect group flex h-full min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-amber-200/70 bg-white shadow-[0_8px_30px_-20px_rgba(120,53,15,.22)] transition duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-[0_18px_45px_-20px_rgba(180,83,9,.2)]">
    <div className="relative h-28 overflow-hidden bg-gradient-to-br from-[#fff0cc] via-amber-100 to-orange-100 px-6 pt-5">
      <div aria-hidden="true" className="absolute -right-6 -top-12 h-44 w-44 rounded-full border-[22px] border-white/40" />
      <ProfileIcon name="medal" className="absolute right-7 top-8 h-14 w-14 -rotate-12 text-amber-600/25" />
      <p className="relative flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-amber-800"><ProfileIcon name="medal" /> Student spotlight</p>
    </div>
    <div className="flex flex-1 flex-col px-6 pb-6">
      <div className="flex items-end justify-between gap-3">
        <ProfilePortrait name={student.name} src={student.imageUrl} student />
        {gradeLabel && <span className="mb-1 max-w-[50%] break-words rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800">{gradeLabel}</span>}
      </div>
      <h3 className="mt-5 break-words text-xl font-extrabold tracking-tight text-slate-950">{student.name}</h3>
      {student.school && <p className="mb-6 mt-2 flex items-start gap-2 text-sm leading-6 text-slate-500"><ProfileIcon name="book" className="mt-1 h-4 w-4 shrink-0 text-slate-400" /><span className="min-w-0 break-words">{student.school}</span></p>}
      <div className="relative mt-auto rounded-2xl border border-amber-100 bg-[#fffbf2] p-5">
        <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-amber-700"><ProfileIcon name="medal" /> Proud achievement</p>
        <p className="mt-3 break-words text-base font-semibold leading-7 text-slate-800">{student.achievement}</p>
      </div>
    </div>
  </article>;
}
