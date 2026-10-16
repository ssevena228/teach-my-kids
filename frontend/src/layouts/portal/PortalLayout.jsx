import { useState } from "react";
import { Outlet } from "react-router-dom";
import { useAppSelector } from "../../app/hooks.js";
import { selectPortal } from "../../features/portal/portalSlice.js";
import AdminSidebar from "../admin/components/AdminSidebar.jsx";
import AdminTopbar from "../admin/components/AdminTopbar.jsx";
import { useSiteSettings } from "../../features/site-settings/hooks/useSiteSettings.js";

const PortalLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAppSelector(selectPortal);
  const siteSettings = useSiteSettings();
  return <div className="dashboard-workspace min-h-screen bg-[#f6f7fb]">
    <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} siteSettings={siteSettings} portalUser={user} />
    <div className="min-w-0 md:ml-64"><AdminTopbar onMenuClick={() => setSidebarOpen(true)} siteSettings={siteSettings} portalUser={user} /><main className="min-w-0 p-2.5 sm:p-5 lg:p-7"><div className="mx-auto w-full max-w-[1600px]"><Outlet /></div></main></div>
  </div>;
};
export default PortalLayout;
