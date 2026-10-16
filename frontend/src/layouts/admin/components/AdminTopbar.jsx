import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logoutAdmin, selectAuth } from "../../../features/auth/authSlice.js";
import { useAppDispatch, useAppSelector } from "../../../app/hooks.js";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "../../../features/notifications/api.js";
import { runtimeConfig } from "../../../config/env.js";
import { logoutPortal, selectPortal } from "../../../features/portal/portalSlice.js";
import { listPortalNotifications, markAllPortalNotificationsRead, markPortalNotificationRead } from "../../../features/portal/api.js";

const adminEventStreamUrl = `${runtimeConfig.apiBaseUrl}/admin-management/notifications/stream`;
const portalEventStreamUrl = `${runtimeConfig.apiBaseUrl}/portal/notifications/stream`;

const BellIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></svg>;
const NotificationIcon = ({ type }) => <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-black ${["student_registration", "student_assigned"].includes(type) ? "bg-indigo-50 text-indigo-600" : ["tutor_registration", "teacher_assigned"].includes(type) ? "bg-violet-50 text-violet-600" : "bg-amber-50 text-amber-700"}`}>{["student_registration", "student_assigned"].includes(type) ? "S" : ["tutor_registration", "teacher_assigned"].includes(type) ? "T" : "Q"}</span>;
const relativeTime = (value) => {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} day${seconds < 172800 ? "" : "s"} ago`;
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const pageTitles = {
  "/admin": ["Dashboard", "Overview of your tuition operations"],
  "/admin/finance": ["Financial Management", "Manage student fees, collections and teacher payouts"],
  "/admin/students": ["Students", "Manage enquiries and student progress"],
  "/admin/teachers": ["Teachers", "Review and manage tutor profiles"],
  "/admin/subjects": ["Subjects", "Manage subjects and specialists"],
  "/admin/queries": ["Quick enquiries", "Follow up on website requests"],
  "/admin/assignments": ["Assignments", "Track tutor and student matches"],
  "/admin/reviews": ["Reviews", "Manage parent feedback"],
  "/admin/about-us": ["About Us", "Manage the public About Us page"],
  "/admin/settings": ["Settings", "Website and contact configuration"],
};

const portalPageTitles = {
  "/portal/dashboard": ["Dashboard", "Your tuition activity at a glance"],
  "/portal/assignments": ["Assignments", "Current and previous tuition assignments"],
  "/portal/security": ["Security", "Manage your portal password"],
};

const AdminTopbar = ({ onMenuClick, siteSettings, portalUser = null }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { user: adminUser } = useAppSelector(selectAuth);
  const { user: sessionPortalUser } = useAppSelector(selectPortal);
  const user = portalUser || sessionPortalUser || adminUser;
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [live, setLive] = useState(false);
  const portalMode = Boolean(portalUser);
  const [pageTitle, pageSubtitle] = (portalMode ? portalPageTitles : pageTitles)[location.pathname] || [portalMode ? "Portal" : "Admin", `${siteSettings.brandName} ${portalMode ? "learning" : "management"} portal`];

  useEffect(() => {
    let active = true;
    const loadNotifications = portalMode ? listPortalNotifications : listNotifications;
    loadNotifications().then(({ data }) => {
      if (!active) return;
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    }).catch(() => {});

    const stream = new EventSource(portalMode ? portalEventStreamUrl : adminEventStreamUrl, { withCredentials: true });
    stream.onopen = () => { if (active) setLive(true); };
    stream.onerror = () => { if (active) setLive(false); };
    stream.onmessage = (event) => {
      if (!active) return;
      try {
        const notification = JSON.parse(event.data);
        setNotifications((current) => [notification, ...current.filter((item) => item._id !== notification._id)].slice(0, 30));
        setUnreadCount((count) => count + 1);
        if (!portalMode) window.dispatchEvent(new CustomEvent("admin-live-update", { detail: notification }));
      } catch {
        // Ignore malformed stream messages and keep the connection alive.
      }
    };
    return () => { active = false; stream.close(); };
  }, [portalMode]);

  const handleLogout = async () => {
    await dispatch(portalMode ? logoutPortal() : logoutAdmin());
    navigate(portalMode ? "/portal/login" : "/login", { replace: true });
  };

  const openNotification = async (notification) => {
    if (!notification.read) {
      setNotifications((current) => current.map((item) => item._id === notification._id ? { ...item, read: true } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
      (portalMode ? markPortalNotificationRead : markNotificationRead)(notification._id).catch(() => {});
    }
    setNotificationsOpen(false);
    navigate(notification.link || (portalMode ? "/portal/dashboard" : "/admin"));
  };

  const markAllRead = async () => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
    setUnreadCount(0);
    await (portalMode ? markAllPortalNotificationsRead : markAllNotificationsRead)().catch(() => {});
  };

  return <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-2 py-2 sm:min-h-20 border-b border-slate-200 bg-white/95 px-3 backdrop-blur sm:px-5 lg:px-7">
    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
      <button type="button" onClick={onMenuClick} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-xl text-slate-700 md:hidden" aria-label="Open navigation menu">☰</button>
      <div className="min-w-0"><p className="truncate text-[9px] sm:text-[10px] font-bold uppercase tracking-[.16em] text-indigo-500">{portalMode ? `${portalUser.role === "teacher" ? "Teacher" : "Student"} Portal` : "Admin"} / {pageTitle}</p><h2 className="mt-0.5 truncate text-sm font-bold text-slate-900 sm:text-lg">{pageTitle}</h2><p className="hidden text-[11px] text-slate-500 lg:block">{pageSubtitle}</p></div>
    </div>

    <div className="flex items-center gap-2 sm:gap-3">
      <div className="relative">
        <button type="button" onClick={() => setNotificationsOpen((value) => !value)} aria-label={`${unreadCount} unread notifications`} aria-expanded={notificationsOpen} className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700">
          <BellIcon />
          {unreadCount > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
        </button>

        {notificationsOpen && <div className="fixed inset-x-3 top-[4.5rem] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[380px]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
            <div><h3 className="text-sm font-bold text-slate-900">Notifications</h3><p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500"><span className={`h-2 w-2 rounded-full ${live ? "animate-pulse bg-emerald-500" : "bg-amber-400"}`} />{live ? "Live updates connected" : "Reconnecting live updates"}</p></div>
            {unreadCount > 0 && <button type="button" onClick={markAllRead} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">Mark all read</button>}
          </div>

          <div className="max-h-[min(65vh,420px)] overflow-y-auto">
            {notifications.length ? notifications.map((notification) => <button key={notification._id} type="button" onClick={() => openNotification(notification)} className={`flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3.5 text-left transition hover:bg-slate-50 ${notification.read ? "bg-white" : "bg-indigo-50/50"}`}>
              <NotificationIcon type={notification.type} />
              <span className="min-w-0 flex-1"><span className="flex items-start justify-between gap-2"><strong className="text-sm text-slate-900">{notification.title}</strong>{!notification.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />}</span><span className="mt-1 block text-xs leading-5 text-slate-600">{notification.message}</span><span className="mt-1 block text-[11px] text-slate-400">{relativeTime(notification.createdAt)}</span></span>
            </button>) : <div className="px-5 py-10 text-center"><div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-400"><BellIcon /></div><p className="mt-3 text-sm font-semibold text-slate-700">You&apos;re all caught up</p><p className="mt-1 text-xs text-slate-500">New activity will appear here live.</p></div>}
          </div>
        </div>}
      </div>

      <span className="hidden items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-2 text-sm font-semibold text-slate-600 lg:flex"><i className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-100 text-xs font-black not-italic text-indigo-700">{(user?.username || user?.name || "A")[0].toUpperCase()}</i>{user?.username || user?.name || "Admin"}</span>
      <button type="button" onClick={handleLogout} className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold sm:px-4 sm:text-sm text-slate-600 hover:bg-slate-50">Logout</button>
    </div>
  </header>;
};

export default AdminTopbar;
