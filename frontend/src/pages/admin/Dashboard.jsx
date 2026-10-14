import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getApiError } from "../../services/api.js";
import { getDashboard } from "../../features/dashboard/api.js";

const statusText = (value = "") => value === "tutor_shortlisting" ? "Searching Teacher" : value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const dateTime = (value) => new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const shortDate = (value) => new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric" });

const MetricIcon = ({ type }) => {
  const paths = {
    student: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    tutor: <><path d="m3 10 9-5 9 5-9 5-9-5Z" /><path d="M7 12.5V17c3 2 7 2 10 0v-4.5M21 10v6" /></>,
    match: <><path d="M8 12h8M13 9l3 3-3 3" /><rect x="3" y="5" width="5" height="14" rx="2" /><rect x="16" y="5" width="5" height="14" rx="2" /></>,
    task: <><path d="M9 5h10M9 12h10M9 19h10" /><path d="m3 5 1 1 2-2M3 12l1 1 2-2M3 19l1 1 2-2" /></>,
  };
  return <svg viewBox="0 0 24 24" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
};

const metricStyles = {
  student: "bg-indigo-50 text-indigo-600 ring-indigo-100",
  tutor: "bg-violet-50 text-violet-600 ring-violet-100",
  match: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  task: "bg-amber-50 text-amber-700 ring-amber-100",
};

const Status = ({ children, tone = "slate" }) => {
  const styles = { slate: "bg-slate-100 text-slate-600", indigo: "bg-indigo-50 text-indigo-700", amber: "bg-amber-50 text-amber-700", emerald: "bg-emerald-50 text-emerald-700" };
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${styles[tone]}`}>{children}</span>;
};

const panelClassName = "min-w-0 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6";

const SectionHeader = ({ title, description, viewAllPath }) => (
  <div className="flex items-center justify-between">
    <div>
      <h2 className="text-lg font-bold text-slate-950">{title}</h2>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
    {viewAllPath && <Link to={viewAllPath} className="text-xs font-bold text-indigo-600">View all →</Link>}
  </div>
);

const RecentRegistrations = ({ title, description, viewAllPath, items, emptyMessage, accent, getDetails, getStatus }) => (
  <div className={panelClassName}>
    <SectionHeader title={title} description={description} viewAllPath={viewAllPath} />
    <div className="mt-5 divide-y divide-slate-100">
      {items?.map((item) => {
        const status = getStatus(item);
        return (
          <div key={item._id} className="flex flex-wrap items-center gap-3 py-3.5">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-black ${accent}`}>
              {item.fullName?.[0]?.toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900">{item.fullName}</p>
              <p className="mt-0.5 truncate text-xs text-slate-500">{getDetails(item)}</p>
            </div>
            <div className="flex w-full items-center justify-between pl-[3.25rem] text-left sm:block sm:w-auto sm:pl-0 sm:text-right">
              <Status tone={status.tone}>{statusText(status.value)}</Status>
              <p className="text-[10px] text-slate-400 sm:mt-1.5">{dateTime(item.createdAt)}</p>
            </div>
          </div>
        );
      })}
      {!items?.length && <p className="py-8 text-center text-sm text-slate-500">{emptyMessage}</p>}
    </div>
  </div>
);

const UpcomingSection = ({ title, description, items, emptyMessage, emptyClassName, accentClassName, itemPath, getTitle, getDetails, getDate }) => (
  <div className={panelClassName}>
    <SectionHeader title={title} description={description} />
    <div className="mt-5 space-y-3">
      {items?.map((item) => {
        const Item = itemPath ? Link : "div";
        return (
          <Item
            key={item._id}
            {...(itemPath ? { to: itemPath } : {})}
            className="flex flex-col items-start gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 hover:border-indigo-200 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <div className="min-w-0">
              <p className="break-words text-sm font-bold text-slate-900">{getTitle(item)}</p>
              <p className="mt-1 text-xs text-slate-500">{getDetails(item)}</p>
            </div>
            <span className={`shrink-0 text-xs font-bold ${accentClassName}`}>{dateTime(getDate(item))}</span>
          </Item>
        );
      })}
      {!items?.length && <p className={`rounded-xl px-4 py-6 text-center text-sm ${emptyClassName}`}>{emptyMessage}</p>}
    </div>
  </div>
);

const ActivityBar = ({ value, chartMax, label, colorClassName, hoverClassName, textClassName }) => (
  <div className="flex h-full flex-col justify-end">
    <span className={`mb-1 text-center text-[9px] font-bold opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 ${textClassName}`}>{value}</span>
    <div
      title={`${value} ${label}`}
      className={`w-2.5 rounded-t-md transition sm:w-5 ${colorClassName} ${hoverClassName}`}
      style={{ height: `${Math.max(value ? 14 : 3, (value / chartMax) * 145)}px` }}
    />
  </div>
);

const alwaysActive = () => true;

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async ({ manual = false, silent = false, isActive = alwaysActive } = {}) => {
    try {
      const { data: result } = await getDashboard();
      if (isActive()) {
        setData(result);
        setError("");
      }
    } catch (requestError) {
      if (isActive() && !silent) setError(getApiError(requestError, "Unable to load dashboard."));
    } finally {
      if (isActive()) {
        setLoading(false);
        if (manual) setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const isActive = () => active;
    const initialRequest = window.setTimeout(() => loadDashboard({ isActive }), 0);
    const refreshFromLiveEvent = () => loadDashboard({ silent: true, isActive });
    window.addEventListener("admin-live-update", refreshFromLiveEvent);
    const interval = window.setInterval(refreshFromLiveEvent, 60000);
    return () => {
      active = false;
      window.clearTimeout(initialRequest);
      window.removeEventListener("admin-live-update", refreshFromLiveEvent);
      window.clearInterval(interval);
    };
  }, [loadDashboard]);

  const refreshDashboard = () => {
    setRefreshing(true);
    loadDashboard({ manual: true });
  };

  const metrics = data?.metrics || {};
  const chartMax = useMemo(() => Math.max(1, ...(data?.weeklyActivity || []).map((item) => item.students + item.tutors)), [data?.weeklyActivity]);
  const cards = [
    { label: "Student enquiries", value: metrics.totalStudents || 0, detail: `${metrics.newStudents || 0} new · ${metrics.studentsToday || 0} today`, type: "student", to: "/admin/students" },
    { label: "Registered tutors", value: metrics.totalTutors || 0, detail: `${metrics.pendingTutors || 0} awaiting review · ${metrics.availableTutors || 0} available`, type: "tutor", to: "/admin/teachers" },
    { label: "Active assignments", value: metrics.activeAssignments || 0, detail: `${metrics.activeTuitions || 0} tuition started · ${metrics.upcomingDemoCount || 0} demos`, type: "match", to: "/admin/assignments" },
    { label: "Open quick enquiries", value: metrics.openHomepageEnquiries || 0, detail: `${metrics.activeSubjects || 0} active subjects`, type: "task", to: "/admin/queries" },
  ];

  return <div className="min-w-0 space-y-3 sm:space-y-5 xl:space-y-6">
    <section className="relative overflow-hidden rounded-2xl bg-[#1e1b4b] p-4 text-white shadow-[0_18px_45px_-24px_rgba(49,46,129,.7)] sm:rounded-3xl sm:p-6 xl:p-8">
      <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-[38px] border-white/[.06]" />
      <div className="absolute bottom-0 right-36 h-28 w-28 rounded-full bg-violet-500/20 blur-2xl" />
      <div className="relative flex flex-col items-stretch gap-4 sm:gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0"><p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[.2em] text-indigo-300">Operations overview</p><h1 className="mt-2 text-xl font-black leading-tight tracking-tight sm:text-2xl lg:text-3xl">Everything that needs your attention.</h1><p className="mt-2 max-w-2xl text-xs leading-5 sm:text-sm sm:leading-6 text-indigo-200">Review new enquiries, verify tutors and keep upcoming follow-ups moving.</p></div>
        <button type="button" onClick={refreshDashboard} disabled={refreshing} className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm lg:w-auto font-semibold backdrop-blur transition hover:bg-white/15 disabled:opacity-60">{refreshing ? "Refreshing..." : "↻ Refresh"}</button>
      </div>
      {data?.generatedAt && <p className="relative mt-4 break-words text-[10px] sm:mt-5 sm:text-[11px] text-indigo-300">Last updated {dateTime(data.generatedAt)} · Live notifications enabled</p>}
    </section>

    {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    {loading ? <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-32 animate-pulse sm:h-36 rounded-2xl bg-white ring-1 ring-slate-200" />)}</div> : <>
      <section className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {cards.map((card) => <Link key={card.label} to={card.to} className="group relative min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-3 sm:rounded-2xl sm:p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg"><div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-400 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100" /><div className="flex items-start justify-between gap-4"><span className={`grid h-9 w-9 place-items-center rounded-lg sm:h-11 sm:w-11 sm:rounded-xl ring-1 ${metricStyles[card.type]}`}><MetricIcon type={card.type} /></span><span className="text-lg text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-500">↗</span></div><div className="mt-3 flex min-w-0 flex-col items-start gap-0.5 sm:mt-4 sm:flex-row sm:items-end sm:gap-2"><strong className="block text-2xl font-black sm:text-3xl tracking-tight text-slate-950">{card.value}</strong><span className="text-xs font-bold leading-4 text-slate-700 sm:pb-1 sm:text-sm">{card.label}</span></div><span className="mt-1.5 block text-[10px] leading-4 text-slate-500 sm:mt-2 sm:text-xs sm:leading-5">{card.detail}</span></Link>)}
      </section>

      <section className="grid min-w-0 gap-3 sm:gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,.65fr)]">
        <div className="min-w-0 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="text-lg font-bold text-slate-950">Registration activity</h2><p className="mt-1 text-xs text-slate-500">Students and tutors added during the last 7 days</p></div><div className="flex gap-3 text-[11px] font-semibold text-slate-500"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-indigo-500" />Students</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-violet-300" />Tutors</span></div></div>
          <div className="relative mt-5 h-48 sm:mt-7 sm:h-52">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-slate-100" /><div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-slate-100" /><div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-slate-100" /><div className="pointer-events-none absolute inset-x-0 bottom-7 h-px bg-slate-200" />
            <div className="relative flex h-full items-stretch gap-2 sm:gap-4">
              {(data?.weeklyActivity || []).map((item) => (
                <div key={item.date} className="group flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-1 items-end justify-center gap-1">
                    <ActivityBar
                      value={item.students}
                      chartMax={chartMax}
                      label="student enquiries"
                      colorClassName="bg-indigo-500"
                      hoverClassName="hover:bg-indigo-600"
                      textClassName="text-indigo-500"
                    />
                    <ActivityBar
                      value={item.tutors}
                      chartMax={chartMax}
                      label="tutor registrations"
                      colorClassName="bg-violet-300"
                      hoverClassName="hover:bg-violet-400"
                      textClassName="text-violet-500"
                    />
                  </div>
                  <span className="mt-2 truncate text-center text-[10px] font-semibold text-slate-400">{shortDate(item.date)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-0 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6"><h2 className="text-lg font-bold text-slate-950">Quick actions</h2><p className="mt-1 text-xs text-slate-500">Common admin workflows</p><div className="mt-5 grid gap-3">{[["Review new students", "/admin/students", `${metrics.newStudents || 0} waiting`], ["Verify tutor profiles", "/admin/teachers", `${metrics.pendingTutors || 0} pending`], ["Manage subject catalog", "/admin/subjects", `${metrics.activeSubjects || 0} active`], ["Check quick enquiries", "/admin/queries", `${metrics.openHomepageEnquiries || 0} open`]].map(([label, to, count]) => <Link key={label} to={to} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-3 text-xs sm:px-4 sm:text-sm font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"><span>{label}</span><span className="flex shrink-0 items-center gap-2 text-[10px] font-medium text-slate-400 sm:gap-3 sm:text-xs">{count}<b className="text-base text-indigo-500">→</b></span></Link>)}</div></div>
      </section>

      <section className="grid min-w-0 gap-3 sm:gap-5 xl:grid-cols-2">
        <RecentRegistrations
          title="Recent student enquiries"
          description="Latest full registration forms"
          viewAllPath="/admin/students"
          items={data?.recentStudents}
          emptyMessage="No student enquiries yet."
          accent="bg-indigo-50 text-indigo-600"
          getDetails={(student) => `${student.classGrade} · ${student.subjectSelection === "all" ? "All subjects" : student.subjects?.join(", ")}`}
          getStatus={(student) => ({ value: student.status, tone: student.status === "new" ? "indigo" : "slate" })}
        />
        <RecentRegistrations
          title="Recent tutor registrations"
          description="Latest tutor applications"
          viewAllPath="/admin/teachers"
          items={data?.recentTutors}
          emptyMessage="No tutor registrations yet."
          accent="bg-violet-50 text-violet-600"
          getDetails={(tutor) => `${tutor.highestQualification} · ${tutor.subjects?.join(", ")}`}
          getStatus={(tutor) => ({ value: tutor.verificationStatus, tone: tutor.verificationStatus === "verified" ? "emerald" : "amber" })}
        />
      </section>

      <section className="grid min-w-0 gap-3 sm:gap-5 xl:grid-cols-2">
        <UpcomingSection
          title="Upcoming follow-ups"
          description="Student calls due in the next 7 days"
          items={data?.upcomingFollowUps}
          emptyMessage="No follow-ups due in the next 7 days."
          emptyClassName="bg-emerald-50 text-emerald-700"
          accentClassName="text-indigo-600"
          itemPath="/admin/students"
          getTitle={(student) => student.fullName}
          getDetails={(student) => `${student.contactNumber} · ${statusText(student.status)}`}
          getDate={(student) => student.nextFollowUpAt}
        />
        <UpcomingSection
          title="Upcoming demos"
          description="Scheduled during the next 7 days"
          items={data?.upcomingDemos}
          emptyMessage="No demos scheduled for the next 7 days."
          emptyClassName="bg-slate-50 text-slate-500"
          accentClassName="text-violet-600"
          getTitle={(demo) => demo.studentEnquiryId?.fullName || "Student"}
          getDetails={(demo) => `Tutor: ${demo.tutorId?.fullName || "Not available"} · ${demo.subjects?.join(", ") || "Subjects pending"}`}
          getDate={(demo) => demo.demoScheduledAt}
        />
      </section>
    </>}
  </div>;
}
