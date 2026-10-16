import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../app/hooks.js";
import { changePortalPassword } from "../../features/portal/api.js";
import { logoutPortal } from "../../features/portal/portalSlice.js";
import { getApiError } from "../../services/api.js";

const PortalSecurity = () => {
  const dispatch = useAppDispatch(); const navigate = useNavigate(); const [form, setForm] = useState({ currentPassword: "", password: "", confirmPassword: "" }); const [message, setMessage] = useState({ type: "", text: "" }); const [saving, setSaving] = useState(false);
  const submit = async (event) => { event.preventDefault(); setSaving(true); setMessage({ type: "", text: "" }); try { const { data } = await changePortalPassword(form); setMessage({ type: "success", text: data.message }); await dispatch(logoutPortal()); setTimeout(() => navigate("/portal/login", { replace: true }), 500); } catch (error) { setMessage({ type: "error", text: getApiError(error, "Unable to change password.") }); } finally { setSaving(false); } };
  return <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.18em] text-violet-600">Account</p><h2 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">Security</h2><p className="mt-2 text-sm text-slate-500">Change your portal password. All existing sessions will be signed out.</p><form onSubmit={submit} className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">{[["currentPassword","Current password"],["password","New password"],["confirmPassword","Confirm new password"]].map(([key, text]) => <label key={key} className="mt-4 first:mt-0 block text-sm font-semibold text-slate-700">{text}<input type="password" autoComplete={key === "currentPassword" ? "current-password" : "new-password"} required minLength={key === "currentPassword" ? undefined : 10} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100" /></label>)}{message.text && <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${message.type === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{message.text}</p>}<button disabled={saving} className="mt-5 w-full rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto">{saving ? "Updating…" : "Update password"}</button></form></div>;
};
export default PortalSecurity;
