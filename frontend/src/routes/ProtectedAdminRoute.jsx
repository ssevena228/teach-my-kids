import { Navigate, Outlet, useLocation } from "react-router-dom";
import { selectAuth } from "../features/auth/authSlice.js";
import { useAppSelector } from "../app/hooks.js";

const ProtectedAdminRoute = () => {
  const { status } = useAppSelector(selectAuth);
  const location = useLocation();

  if (status === "idle" || status === "loading") {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50" aria-live="polite">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-4 text-sm font-medium text-slate-600">Verifying your session…</p>
        </div>
      </main>
    );
  }

  if (status !== "authenticated") {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

export default ProtectedAdminRoute;
