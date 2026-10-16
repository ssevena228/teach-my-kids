import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../app/hooks.js";
import { selectPortal } from "../features/portal/portalSlice.js";

const ProtectedPortalRoute = () => {
  const { status } = useAppSelector(selectPortal); const location = useLocation();
  if (["idle", "loading"].includes(status)) return <main className="grid min-h-screen place-items-center bg-slate-50"><div className="text-center"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" /><p className="mt-4 text-sm text-slate-600">Verifying portal access…</p></div></main>;
  return status === "authenticated" ? <Outlet /> : <Navigate to="/portal/login" state={{ from: location }} replace />;
};
export default ProtectedPortalRoute;
