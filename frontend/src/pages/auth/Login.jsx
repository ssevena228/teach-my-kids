import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  clearAuthError,
  loginAdmin,
  selectAuth,
} from "../../features/auth/authSlice.js";
import { useAppDispatch, useAppSelector } from "../../app/hooks.js";
import PortalBrandMark from "../../features/portal/components/PortalBrandMark.jsx";
import { useSiteSettings } from "../../features/site-settings/hooks/useSiteSettings.js";

const Login = () => {
  const navigate = useNavigate();
  const settings = useSiteSettings();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { error, loginStatus, status } = useAppSelector(selectAuth);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const requestedPath = location.state?.from;
  const destination = requestedPath?.pathname?.startsWith("/admin")
    ? `${requestedPath.pathname}${requestedPath.search || ""}${requestedPath.hash || ""}`
    : "/admin";

  useEffect(() => {
    if (status === "authenticated") navigate(destination, { replace: true });
  }, [destination, navigate, status]);

  useEffect(() => () => dispatch(clearAuthError()), [dispatch]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = await dispatch(loginAdmin({ username: username.trim(), password }));
    if (loginAdmin.fulfilled.match(result)) {
      navigate(destination, { replace: true });
    }
  };

  const isSubmitting = loginStatus === "loading" || status === "loading";

  return (
    <main className="gw-hero flex min-h-screen items-center justify-center px-5 py-10 text-brand-text sm:py-16">
      <div className="w-full max-w-md">
        <div className="mb-7 flex items-center justify-center gap-3">
          <PortalBrandMark />
          <div>
            <p className="text-lg font-extrabold tracking-tight">{settings.brandName || "Teach My Kids"}</p>
            <p className="mt-0.5 text-xs font-medium text-brand-muted">Administration portal</p>
          </div>
        </div>
      <form
        onSubmit={handleSubmit}
        aria-labelledby="admin-login-title"
        className="w-full rounded-3xl border border-indigo-100 bg-brand-surface p-6 shadow-xl shadow-indigo-950/5 sm:p-9"
      >
        <div aria-hidden="true" className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
            <rect x="5" y="10" width="14" height="11" rx="3" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2" />
          </svg>
        </div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-primary">Admin access</p>
        <h1 id="admin-login-title" className="text-3xl font-extrabold tracking-tight">Welcome back</h1>
        <p className="mt-2 text-sm leading-6 text-brand-muted">
          Sign in to manage your learning community.
        </p>

        <label className="mt-7 block text-sm font-semibold text-brand-text">
          Username
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            placeholder="Enter your username"
            className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50/60 px-4 py-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-brand-primary focus:bg-white focus:ring-4 focus:ring-brand-primary/10"
          />
        </label>  

        <label className="mt-5 block text-sm font-semibold text-brand-text">
          Password
          <span className="relative mt-2 block">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              placeholder="Enter your password"
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50/60 px-4 py-3 pr-20 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-brand-primary focus:bg-white focus:ring-4 focus:ring-brand-primary/10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={`${showPassword ? "Hide" : "Show"} password`}
              aria-pressed={showPassword}
              className="absolute inset-y-1 right-1 rounded-lg px-3 text-xs font-semibold text-brand-primary hover:bg-brand-primary/5 focus-visible:outline-2 focus-visible:outline-brand-primary"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
        </label>

        {error && <p role="alert" className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-7 min-h-12 w-full rounded-xl bg-brand-primary px-4 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/15 transition hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === "loading" ? "Checking session..." : isSubmitting ? "Signing in..." : "Sign in"}
        </button>

        <button
          type="button"
          onClick={() => navigate("/")}
          className="mt-3 min-h-12 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-brand-muted transition hover:border-indigo-200 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <span aria-hidden="true" className="mr-2">←</span> Return to site
        </button>
        <p className="mt-6 border-t border-slate-100 pt-5 text-center text-xs leading-5 text-brand-muted">
          For authorized administrators only.
        </p>
      </form>
      <p className="mt-6 text-center text-xs leading-5 text-brand-muted">Helping every child learn, grow, and thrive.</p>
      </div>
    </main>
  );
};

export default Login;
