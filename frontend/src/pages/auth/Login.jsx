import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  clearAuthError,
  loginAdmin,
  selectAuth,
} from "../../features/auth/authSlice.js";
import { useAppDispatch, useAppSelector } from "../../app/hooks.js";

const Login = () => {
  const navigate = useNavigate();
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
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-xl bg-white p-5 shadow-sm sm:p-8"
      >
        <h1 className="text-2xl font-bold text-gray-900">Admin login</h1>
        <p className="mt-2 text-sm text-gray-600">
          Sign in to access the admin panel.
        </p>

        <label className="mt-6 block text-sm font-medium text-gray-700">
          Username
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            className="mt-2 w-full rounded-lg border px-3 py-2 outline-none focus:border-indigo-600"
          />
        </label>

        <label className="mt-4 block text-sm font-medium text-gray-700">
          Password
          <span className="relative mt-2 block">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="w-full rounded-lg border px-3 py-2 pr-16 outline-none focus:border-indigo-600"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={`${showPassword ? "Hide" : "Show"} password`}
              className="absolute inset-y-0 right-3 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
        </label>

        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-6 w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === "loading" ? "Checking session..." : isSubmitting ? "Signing in..." : "Sign in"}
        </button>

        <button
          type="button"
          onClick={() => navigate("/")}
          className="mt-3 w-full rounded-lg border px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          Return to site
        </button>
      </form>
    </main>
  );
};

export default Login;
