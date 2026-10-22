import PolicyEditor from "./PolicyEditor.jsx";
import useToastMessage from "../../../../components/ui/toast/useToastMessage.js";
import { useEffect, useState } from "react";
import { getApiError } from "../../../../services/api.js";
import { getAdminHomepage, updateHomepage } from "../../api.js";

export default function HomepageManager() {
  const [content, setContent] = useState(null);
  const [message, setMessage] = useToastMessage("");
  const [busy, setBusy] = useState(false);
  const [policiesOpen, setPoliciesOpen] = useState(false);
  useEffect(() => { getAdminHomepage().then(({ data }) => setContent(data.content)).catch((error) => setMessage(getApiError(error, "Unable to load homepage content."), "error")); }, [setMessage]);
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setMessage("");
    try { const { data } = await updateHomepage(content); setContent(data.content); setMessage(data.message); }
    catch (error) { setMessage(getApiError(error, "Unable to save content."), "error"); }
    finally { setBusy(false); }
  };
  return <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 sm:rounded-2xl">
    <button type="button" onClick={() => setPoliciesOpen((open) => !open)} aria-expanded={policiesOpen} aria-controls="policy-page-fields" className="flex w-full items-center justify-between gap-4 p-4 text-left transition hover:bg-slate-50 sm:p-6">
      <span><span className="block text-lg font-bold text-slate-950 sm:text-xl">Policy pages</span><span className="mt-1.5 block text-xs text-slate-500 sm:text-sm">Manage the policy text shown on the public website.</span></span>
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition duration-200 ${policiesOpen ? "rotate-180 border-indigo-200 bg-indigo-50 text-indigo-700" : ""}`} aria-hidden="true"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg></span>
    </button>



    {policiesOpen && <div id="policy-page-fields" className="border-t border-slate-100 p-4 sm:p-6">
      {content ? <form onSubmit={save} className="space-y-5">
        <p className="text-xs leading-5 text-slate-500 sm:text-sm">Enter the business-approved policy text. Saved text appears publicly. No refund or payment terms are assumed.</p>
        <div className="space-y-5">{[["privacy", "Privacy Policy"], ["terms", "Terms & Conditions"], ["cancellation", "Refund / Cancellation Policy"]].map(([key, label]) => <PolicyEditor key={key} label={label} value={content.policies?.[key] || ""} onChange={(value) => setContent({ ...content, policies: { ...content.policies, [key]: value } })} />)}</div>
        <button disabled={busy} className="gw-button w-full text-xs sm:w-auto sm:text-sm">{busy ? "Saving…" : "Save policies"}</button>
      </form> : !message && <p className="text-xs text-slate-500 sm:text-sm">Loading policies…</p>}
    </div>}
  </section>;
}
