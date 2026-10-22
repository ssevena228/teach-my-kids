import ToastMessage from "../../../../components/ui/toast/ToastMessage.jsx";
import { useId, useState } from "react";
import Select from "../../../../components/ui/Select.jsx";
import { useFinancePreview } from "../../hooks/useFinancePreview.js";
import AssignmentFeeBreakdown from "../AssignmentFeeBreakdown.jsx";
const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export default function CommercialFields({ form, update, showStartDate = true }) {
  const commissionId = useId();
  const { finance, error, loading } = useFinancePreview(form);
  const [customGst, setCustomGst] = useState(() => ![0, 18].includes(Number(form.gstRate ?? 18)));
  const rate = form.gstRate ?? 18;
  const chooseGst = (value) => {
    setCustomGst(value === "custom");
    update("gstRate", value === "custom" ? "" : Number(value));
  };
  return <>
    {showStartDate && <label className="text-sm font-medium text-slate-700">Tuition start date <span className="text-red-500">*</span><input className={inputClass} type="date" value={form.tuitionStartedAt} onChange={(event) => update("tuitionStartedAt", event.target.value)} required /></label>}
    <label className="text-sm font-medium text-slate-700">Parent / student fee (₹) <span className="text-red-500">*</span><input className={inputClass} type="number" min="0.01" max="9999999999.99" step="0.01" value={form.agreedFee} onChange={(event) => update("agreedFee", event.target.value)} placeholder="Enter the agreed tuition fee" required /></label>
    <label className="text-sm font-medium text-slate-700">Tutor payout (₹) <span className="text-red-500">*</span><input className={inputClass} type="number" min="0.01" max="9999999999.99" step="0.01" value={form.tutorFee} onChange={(event) => update("tutorFee", event.target.value)} placeholder="Amount payable to tutor" required /></label>
    <label className="text-sm font-medium text-slate-700">Fee cycle <span className="text-red-500">*</span><Select className={inputClass} value={form.feeCycle} onChange={(event) => update("feeCycle", event.target.value)} required><option value="monthly">Monthly</option><option value="hourly">Hourly</option></Select></label>
    <label className="text-sm font-medium text-slate-700">GST rate<Select className={inputClass} value={customGst ? "custom" : String(rate)} onChange={(event) => chooseGst(event.target.value)}><option value="18">18%</option><option value="0">0% — No GST</option><option value="custom">Custom rate</option></Select></label>
    {customGst && <label className="text-sm font-medium text-slate-700">Custom GST (%)<input className={inputClass} type="number" min="0" max="100" step="0.01" value={rate} onChange={(event) => update("gstRate", event.target.value)} required /></label>}
    <label className="text-sm font-medium text-slate-700">GST calculation<Select className={inputClass} value={form.gstMode || "exclusive"} onChange={(event) => update("gstMode", event.target.value)}><option value="exclusive">Add GST on top of fee</option><option value="inclusive">GST included in fee</option></Select></label>
    <div className="text-sm font-medium text-slate-700">
      <label htmlFor={commissionId}>Commission (₹, optional)</label><div className="flex items-center gap-2"><input id={commissionId} className={`${inputClass} min-w-0 flex-1`} type="number" min="0" max="9999999999.99" step="0.01" value={form.tutorCommission} onChange={(event) => update("tutorCommission", event.target.value)} placeholder="Enter manually or calculate" /><button type="button" onClick={() => update("tutorCommission", finance.platformMargin.toFixed(2))} disabled={!finance} className="mt-1.5 shrink-0 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50">Auto Calculate</button></div>
      <p className="mt-1 text-xs font-normal text-slate-500">Auto = fee before GST − tutor payout. You can edit the amount; fee changes will not overwrite it.</p>
    </div>
    <label className="text-sm font-medium text-slate-700">Commission schedule<Select className={inputClass} value={form.commissionCycle} onChange={(event) => update("commissionCycle", event.target.value)} disabled={form.tutorCommission === ""}><option value="one_time">One-time</option><option value="monthly">Monthly</option></Select><span className="mt-1 block text-xs font-normal text-slate-500">Only used when commission is entered. Commission is not added to the parent total.</span></label>
    <div aria-live="polite" className="sm:col-span-2">{finance && <AssignmentFeeBreakdown finance={{ ...finance, feeCycle: form.feeCycle }} showMargin />}{loading && <p className="text-xs text-slate-500">Calculating fee breakdown…</p>}{error && <ToastMessage message={error} />}</div>
    <label className="text-sm font-medium text-slate-700 sm:col-span-2">Commission note (optional)<textarea className={inputClass} rows="2" maxLength="500" value={form.commissionNotes} onChange={(event) => update("commissionNotes", event.target.value)} placeholder="Payment date, method or other details" /></label>
  </>;
}
