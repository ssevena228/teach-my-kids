import { useEffect, useState } from "react";
import { getApiError } from "../../../../services/api.js";
import { getAdminHomepage, updateHomepage } from "../../api.js";

export default function HomepageManager() {
  const [content, setContent] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { getAdminHomepage().then(({ data }) => setContent(data.content)).catch((error) => setMessage(getApiError(error, "Unable to load homepage content."))); }, []);
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try { const { data } = await updateHomepage(content); setContent(data.content); setMessage(data.message); }
    catch (error) { setMessage(getApiError(error, "Unable to save content.")); }
    finally { setBusy(false); }
  };
  return <section className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6"><h2 className="text-lg font-bold sm:text-xl">Homepage content</h2><p className="mt-2 text-xs sm:text-sm text-slate-500">Manage service areas and policy pages shown on the public website.</p>{message && <p role="status" className="mt-4 rounded-xl bg-indigo-50 p-3 text-xs sm:text-sm text-indigo-900">{message}</p>}{content ? <form onSubmit={save} className="mt-5 space-y-4 sm:mt-6 sm:space-y-6">
    <><label className="gw-label text-xs sm:text-sm">Active service areas (one city or locality per line)<textarea rows={4} className="gw-input text-xs sm:text-sm" value={content.serviceAreas.join("\n")} onChange={(e) => setContent({ ...content, serviceAreas: e.target.value.split("\n") })} onBlur={() => setContent({ ...content, serviceAreas: content.serviceAreas.map((area) => area.trim()).filter(Boolean) })} /></label><p className="text-xs text-slate-500">Only enter locations where home tuition is currently available. Empty lists display an availability enquiry message.</p>
    <details className="rounded-xl border border-slate-200 p-3 sm:p-4"><summary className="cursor-pointer text-xs font-semibold sm:text-sm">Policy pages</summary><p className="my-4 text-xs sm:text-sm text-slate-500">Enter the business-approved policy text. Saved text appears publicly. No refund or payment terms are assumed.</p>{[["privacy", "Privacy Policy"], ["terms", "Terms & Conditions"], ["cancellation", "Refund / Cancellation Policy"]].map(([key, label]) => <label key={key} className="gw-label mt-4 text-xs sm:text-sm">{label}<textarea rows={7} maxLength={20000} value={content.policies?.[key] || ""} onChange={(e) => setContent({ ...content, policies: { ...content.policies, [key]: e.target.value } })} className="gw-input text-xs sm:text-sm" /></label>)}</details></>
    <button disabled={busy} className="gw-button w-full text-xs sm:w-auto sm:text-sm">{busy ? "Saving…" : "Save homepage settings"}</button>
  </form> : !message && <p className="mt-4 text-xs sm:text-sm">Loading content…</p>}</section>;
}
