import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { activatePortal } from "../../features/portal/api.js";
import { getApiError } from "../../services/api.js";

const PortalActivate = () => {
  const [params] = useSearchParams(); const token = params.get("token") || "";
  const [form, setForm] = useState({ password: "", confirmPassword: "" }); const [status, setStatus] = useState({ type: "", message: "", loginId: "" }); const [saving, setSaving] = useState(false);
  const submit = async (event) => { event.preventDefault(); setSaving(true); setStatus({ type: "", message: "", loginId: "" }); try { const { data } = await activatePortal({ token, ...form }); setStatus({ type: "success", message: data.message, loginId: data.loginId }); } catch (error) { setStatus({ type: "error", message: getApiError(error, "Unable to activate account."), loginId: "" }); } finally { setSaving(false); } };
  return <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10"><form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl sm:p-8"><h1 className="text-2xl font-bold text-slate-950">Create portal password</h1><p className="mt-2 text-sm text-slate-600">Use at least 10 characters with uppercase, lowercase and a number.</p>
    {!token && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">Activation token is missing.</p>}
    {status.type !== "success" && <><label className="mt-6 block text-sm font-semibold">New password<input type="password" autoComplete="new-password" minLength="10" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-2 w-full rounded-xl border px-4 py-3" /></label><label className="mt-4 block text-sm font-semibold">Confirm password<input type="password" autoComplete="new-password" minLength="10" required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="mt-2 w-full rounded-xl border px-4 py-3" /></label><button disabled={!token || saving} className="mt-6 w-full rounded-xl bg-violet-600 px-4 py-3 font-bold text-white disabled:opacity-50">{saving ? "Activating…" : "Activate account"}</button></>}
    {status.message && <div className={`mt-5 rounded-xl p-4 text-sm ${status.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{status.message}{status.loginId && <strong className="mt-2 block text-base">Portal ID: {status.loginId}</strong>}</div>}<Link to="/portal/login" className="mt-5 block text-center text-sm font-bold text-violet-700">Go to portal login</Link>
  </form></main>;
};
export default PortalActivate;
