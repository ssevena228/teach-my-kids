import PortalFees from "../../features/portal/components/PortalFees.jsx";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAppSelector } from "../../app/hooks.js";
import TeacherAvailability from "../../features/portal/components/TeacherAvailability.jsx";
import { getPortalDashboard } from "../../features/portal/api.js";
import { selectPortal } from "../../features/portal/portalSlice.js";
import { getApiError } from "../../services/api.js";

const label = (value) => String(value || "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const date = (value) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Not scheduled";
const Card = ({ title, value }) => <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-2xl sm:p-5"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-xs">{title}</p><p className="mt-2 break-words text-sm font-medium leading-6 text-slate-700 sm:text-base">{value}</p></div>;

const PortalDashboard = () => {
  const { user } = useAppSelector(selectPortal); const [data, setData] = useState(null); const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => getPortalDashboard({ signal: controller.signal })
      .then(({ data: result }) => { if (!controller.signal.aborted) { setData(result); setError(""); } })
      .catch((err) => { if (!controller.signal.aborted) setError(getApiError(err, "Unable to load your dashboard.")); });
    refresh();
    window.addEventListener("focus", refresh);
    return () => { controller.abort(); window.removeEventListener("focus", refresh); };
  }, []);
  if (!data && !error) return <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500">Loading dashboard…</div>;
  if (error) return <div className="rounded-2xl bg-red-50 p-5 text-red-700">{error}</div>;
  const profile = data.profile || {}; const assignments = data.assignments || []; const active = assignments.filter((item) => item.active); const teacher = data.role === "teacher";
  return <div className="space-y-6">
    <section className="relative overflow-hidden rounded-2xl bg-[#1e1b4b] p-4 text-white shadow-[0_18px_45px_-24px_rgba(49,46,129,.7)] sm:rounded-3xl sm:p-6 xl:p-8"><div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-[38px] border-white/[.06]" /><div className="relative"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-indigo-300 sm:text-[11px]">{teacher ? "Teacher overview" : "Student overview"}</p><h2 className="mt-2 text-xl font-black tracking-tight sm:text-2xl lg:text-3xl">Welcome back, {profile.fullName}</h2><p className="mt-2 text-xs text-indigo-200 sm:text-sm">{teacher ? `${profile.highestQualification} · ${profile.teachingExperience} years experience` : `${profile.classGrade} · ${profile.schoolName}`}</p></div></section>
    <section className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4"><Card title="Portal ID" value={user.loginId} /><Card title="Profile status" value={label(teacher ? profile.verificationStatus : profile.status)} /><Card title={teacher ? "Availability" : "Subjects"} value={teacher ? label(profile.availabilityStatus) : profile.subjectSelection === "all" ? "All subjects" : (profile.subjects || []).join(", ")} /><Card title={teacher ? "Assigned students" : "Tutor assignments"} value={active.length} /></section>
    <PortalFees teacher={teacher} finance={data.finance} assignments={assignments} />
    {teacher && <TeacherAvailability value={profile.availabilityStatus} onUpdated={(availabilityStatus) => setData((current) => ({ ...current, profile: { ...current.profile, availabilityStatus } }))} />}
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-950">Recent {teacher ? "students" : "tutor activity"}</h2><p className="mt-1 text-sm text-slate-500">Latest active tuition assignments.</p></div><Link to="/portal/assignments" className="rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-bold text-white">View all</Link></div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">{active.slice(0, 4).map((item) => { const person = teacher ? item.studentEnquiryId : item.tutorId; return <article key={item._id} className="rounded-2xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">{person?.fullName || "Profile unavailable"}</h3><p className="mt-1 text-xs text-slate-500">{item.subjects?.join(", ") || "All subjects"}</p></div><span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-700">{label(item.status)}</span></div><div className="mt-4 grid grid-cols-2 gap-3 text-xs"><div><p className="text-slate-400">Mode</p><p className="mt-1 font-semibold text-slate-700">{item.tuitionMode}</p></div><div><p className="text-slate-400">Demo</p><p className="mt-1 font-semibold text-slate-700">{date(item.demoScheduledAt)}</p></div></div></article>; })}{!active.length && <p className="rounded-xl bg-slate-50 px-4 py-10 text-center text-sm text-slate-500 lg:col-span-2">No active assignments yet.</p>}</div>
    </section>
  </div>;
};
export default PortalDashboard;
