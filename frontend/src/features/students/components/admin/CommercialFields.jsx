import Select from "../../../../components/ui/Select.jsx";
const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export default function CommercialFields({ form, update, showStartDate = true }) {
  return <>
    {showStartDate && <label className="text-sm font-medium text-slate-700">Tuition start date <span className="text-red-500">*</span><input className={inputClass} type="date" value={form.tuitionStartedAt} onChange={(event) => update("tuitionStartedAt", event.target.value)} required /></label>}
    <label className="text-sm font-medium text-slate-700">Parent / student fee (₹) <span className="text-red-500">*</span><input className={inputClass} type="number" min="1" step="0.01" value={form.agreedFee} onChange={(event) => update("agreedFee", event.target.value)} placeholder="Amount charged to parent" required /></label>
    <label className="text-sm font-medium text-slate-700">Tutor payout (₹) <span className="text-red-500">*</span><input className={inputClass} type="number" min="1" step="0.01" value={form.tutorFee} onChange={(event) => update("tutorFee", event.target.value)} placeholder="Amount payable to tutor" required /></label>
    <label className="text-sm font-medium text-slate-700">Fee cycle <span className="text-red-500">*</span><Select className={inputClass} value={form.feeCycle} onChange={(event) => update("feeCycle", event.target.value)} required><option value="monthly">Monthly</option><option value="hourly">Hourly</option></Select></label>
    <label className="text-sm font-medium text-slate-700">Commission charged to tutor (₹, optional)<input className={inputClass} type="number" min="0" step="0.01" value={form.tutorCommission} onChange={(event) => update("tutorCommission", event.target.value)} placeholder="Leave blank if no commission" /></label>
    <label className="text-sm font-medium text-slate-700">Commission schedule<Select className={inputClass} value={form.commissionCycle} onChange={(event) => update("commissionCycle", event.target.value)} disabled={form.tutorCommission === ""}><option value="one_time">One-time</option><option value="monthly">Monthly</option></Select><span className="mt-1 block text-xs font-normal text-slate-500">Only used when commission is entered.</span></label>
    <label className="text-sm font-medium text-slate-700 sm:col-span-2">Commission note (optional)<textarea className={inputClass} rows="2" maxLength="500" value={form.commissionNotes} onChange={(event) => update("commissionNotes", event.target.value)} placeholder="Payment date, method or other details" /></label>
  </>;
}
