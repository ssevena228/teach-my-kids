import { useState } from "react";
import { Outlet } from "react-router-dom";
import AdminSidebar from "./components/AdminSidebar.jsx";
import AdminTopbar from "./components/AdminTopbar.jsx";
import { useSiteSettings } from "../../features/site-settings/hooks/useSiteSettings.js";

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const siteSettings = useSiteSettings();
  return (
    <div className="dashboard-workspace admin-workspace min-h-screen bg-[#f6f7fb]">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} siteSettings={siteSettings} />
      <div className="min-w-0 md:ml-64">
        <AdminTopbar onMenuClick={() => setSidebarOpen(true)} siteSettings={siteSettings} />
        <main className="admin-content min-w-0 p-2.5 sm:p-5 lg:p-7">
          <div className="mx-auto w-full max-w-[1600px]"><Outlet /></div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
