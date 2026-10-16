import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../../app/hooks.js";
import { clearPortalError, loginPortal, selectPortal } from "../portalSlice.js";

const roleContent = {
  student: { label: "Student ID", placeholder: "TMK-S-XXXXXX", button: "Sign in as Student" },
  teacher: { label: "Teacher ID or registered email", placeholder: "TMK-T-XXXXXX", button: "Sign in as Teacher" },
};

const PortalLoginForm = ({ role, onSuccess, autoFocus = false }) => {
  const dispatch = useAppDispatch();
  const { loginStatus, error } = useAppSelector(selectPortal);
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const content = roleContent[role];

  useEffect(() => {
    dispatch(clearPortalError());
  }, [dispatch]);

  const submit = async (event) => {
    event.preventDefault();
    const result = await dispatch(loginPortal({ role, identifier: form.identifier.trim(), password: form.password }));
    if (loginPortal.fulfilled.match(result)) onSuccess?.(result.payload);
  };

  return <form onSubmit={submit}>
    <label className="block text-sm font-semibold text-slate-700">{content.label}<input autoFocus={autoFocus} autoComplete="username" required value={form.identifier} onChange={(event) => setForm((current) => ({ ...current, identifier: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100" placeholder={content.placeholder} /></label>
    <label className="mt-4 block text-sm font-semibold text-slate-700">Password<span className="relative mt-2 block"><input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-16 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-0 right-4 text-xs font-bold text-violet-700">{showPassword ? "Hide" : "Show"}</button></span></label>
    {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    <button disabled={loginStatus === "loading"} className="mt-6 w-full rounded-xl bg-violet-600 px-4 py-3 font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60">{loginStatus === "loading" ? "Signing in…" : content.button}</button>
  </form>;
};

export default PortalLoginForm;
