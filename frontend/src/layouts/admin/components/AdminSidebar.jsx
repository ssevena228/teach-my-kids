import { NavLink } from "react-router-dom";
import { imageUrl } from "../../../utils/media.js";

const adminMenuItems = [
  { name: "Dashboard", path: "/admin", icon: "dashboard" },
  { name: "Students", path: "/admin/students", icon: "students" },
  { name: "Teachers", path: "/admin/teachers", icon: "teachers" },
  { name: "Subjects", path: "/admin/subjects", icon: "subjects" },
  { name: "Quick enquiries", path: "/admin/queries", icon: "queries" },
  { name: "Financial Management", path: "/admin/finance", icon: "finance" },
  { name: "Assignments", path: "/admin/assignments", icon: "assignments" },
  { name: "Reviews", path: "/admin/reviews", icon: "reviews" },
  { name: "About Us", path: "/admin/about-us", icon: "about" },
  { name: "Settings", path: "/admin/settings", icon: "settings" },
];

const NavIcon = ({ name }) => {
  const paths = {
    finance: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 10h18M7 15h3M15 15h2M7 3v4M17 3v4" /></>,
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
    students: <><circle cx="9" cy="8" r="4" /><path d="M2 21a7 7 0 0 1 14 0M17 5a4 4 0 0 1 0 7M18 15a6 6 0 0 1 4 6" /></>,
    teachers: <><path d="m3 9 9-5 9 5-9 5-9-5Z" /><path d="M7 12v5c3 2 7 2 10 0v-5M21 9v6" /></>,
    subjects: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></>,
    queries: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" /><path d="M8 9h8M8 13h5" /></>,
    assignments: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 3v4h6V3M8 12h8M8 16h6" /></>,
    reviews: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    about: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
  };
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
};

const AdminSidebar = ({ open, onClose, siteSettings, portalUser = null }) => {
  const roleName = portalUser?.role === "teacher" ? "Teacher" : "Student";
  const menuItems = portalUser ? [
    { name: "Dashboard", path: "/portal/dashboard", icon: "dashboard" },
    { name: portalUser.role === "teacher" ? "Assigned Students" : "Assigned Teacher", path: "/portal/assignments", icon: "students" },
    { name: "Security", path: "/portal/security", icon: "settings" },
  ] : adminMenuItems;
  return <>
  {open && <button type="button" onClick={onClose} className="fixed inset-0 z-40 bg-slate-950/50 md:hidden" aria-label="Close navigation menu" />}
  <aside className={`fixed left-0 top-0 z-50 flex h-dvh w-[min(18rem,calc(100vw-2rem))] md:w-64 flex-col overflow-hidden bg-[#111827] text-white shadow-2xl transition-transform duration-200 md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
    <div className="flex h-20 items-center justify-between border-b border-white/10 px-5">
      <div className="flex min-w-0 items-center gap-3">{siteSettings.logoUrl ? <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10 p-1"><img src={imageUrl(siteSettings.logoUrl)} alt="" className="h-full w-full object-contain" /></span> : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-lg font-black shadow-lg shadow-indigo-950">G</span>}<span className="min-w-0"><strong className="block truncate text-base tracking-tight">{siteSettings.brandName}</strong><small className="block text-[10px] font-bold uppercase tracking-[.18em] text-indigo-300">{portalUser ? `${roleName} portal` : "Admin portal"}</small></span></div>
      <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg text-xl text-slate-400 hover:bg-white/10 md:hidden" aria-label="Close navigation menu">×</button>
    </div>
    <div className="px-5 pb-2 pt-6 text-[10px] font-bold uppercase tracking-[.18em] text-slate-500">Workspace</div>
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
      {menuItems.map((item) => <NavLink key={item.path} to={item.path} end={item.path === "/admin" || item.path === "/portal/dashboard"} onClick={onClose} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${isActive ? "bg-indigo-600 text-white shadow-lg shadow-indigo-950/40" : "text-slate-400 hover:bg-white/[.06] hover:text-white"}`}><span className="grid h-8 w-8 place-items-center rounded-lg bg-white/[.05] transition group-hover:bg-white/10"><NavIcon name={item.icon} /></span>{item.name}</NavLink>)}
    </nav>
    <div className="border-t border-white/10 p-4"><a href="/" target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl bg-white/[.05] px-4 py-3 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"><span>View public website</span><span>↗</span></a></div>
  </aside>
</>;
};

export default AdminSidebar;
