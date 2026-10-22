import ToastMessage from "../../../components/ui/toast/ToastMessage.jsx";
import { useEffect, useRef, useState } from "react";
import Select from "../../../components/ui/Select.jsx";
import { getApiError } from "../../../services/api.js";
import * as api from "../api.js";
import PartyPicker from "./PartyPicker.jsx";
import { money, date, today, inputClass, buttonClass } from "../format.js";

const ErrorText = ({ children }) => <ToastMessage message={children} />;
export const Field = ({ label, children }) => <label className="block text-sm font-medium text-slate-700">{label}{children}</label>;
export function BillForm({ studentId: initialStudentId, onSuccess }) {
  const [studentId, setStudentId] = useState(initialStudentId || ""); const [ledger, setLedger] = useState(null);
  const [form, setForm] = useState({ assignmentId: "", month: today().slice(0, 7), pricingRule: "prorata", gstMode: "", dueDate: "", lastTeachingDate: "", feeOverride: "", payoutOverride: "", quantity: "", note: "" });
  const [preview, setPreview] = useState(null); const [previewPending, setPreviewPending] = useState(false); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const key = useRef(crypto.randomUUID());
  useEffect(() => {
    if (!studentId) return undefined;
    const controller = new AbortController();
    api.getFinanceLedger("student", studentId, { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      setLedger(data.ledger);
      const active = data.ledger.assignments.filter((assignment) => assignment.active);
      if (active.length === 1) setForm((old) => ({ ...old, assignmentId: active[0].id }));
    }).catch((err) => { if (!controller.signal.aborted) setError(getApiError(err, "Unable to load billing setup.")); });
    return () => controller.abort();
  }, [studentId]);
  const current = ledger?.profile.id === studentId ? ledger : null;
  const selected = current?.assignments.find((assignment) => assignment.id === form.assignmentId);
  const change = (name, value) => { setForm((old) => ({ ...old, [name]: value, ...(name === "assignmentId" ? { pricingRule: "prorata", gstMode: "", feeOverride: "", payoutOverride: "" } : {}) })); setPreview(null); setError(""); key.current = crypto.randomUUID(); };
  const feeCycle = selected?.feeCycle;
  useEffect(() => {
    if (!form.assignmentId || !form.month || !feeCycle || (feeCycle === "hourly" && !form.quantity) || (form.pricingRule === "manual" && (!form.feeOverride || form.payoutOverride === "")) || (selected && !selected.active && !selected.endedAt && !form.lastTeachingDate)) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setPreviewPending(true); setError("");
      api.previewFinanceBill({ ...form, gstMode: form.gstMode || undefined, pricingRule: feeCycle === "hourly" ? "hours" : form.pricingRule }, { signal: controller.signal }).then(({ data }) => {
        if (!controller.signal.aborted) setPreview(data.preview);
      }).catch((err) => { if (!controller.signal.aborted) setError(getApiError(err, "Unable to calculate this month's fee.")); }).finally(() => { if (!controller.signal.aborted) setPreviewPending(false); });
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [form, feeCycle, selected]);
  const save = async () => {
    setBusy(true); setError("");
    try { const { data } = await api.createFinanceBill({ ...form, gstMode: form.gstMode || undefined, pricingRule: feeCycle === "hourly" ? "hours" : form.pricingRule, previewToken: preview.previewToken, issueNow: true, idempotencyKey: key.current }); onSuccess(data.message); }
    catch (err) { setError(getApiError(err, "Unable to create bill.")); } finally { setBusy(false); }
  };
  return <form onSubmit={(event) => event.preventDefault()} className="space-y-5"><fieldset disabled={busy} className="space-y-5 disabled:opacity-70">
    <PartyPicker value={studentId} onChange={(value) => { setStudentId(value); change("assignmentId", ""); }} />
    {current && <>
      <p className="rounded-lg bg-indigo-50 p-3 text-xs leading-5 text-indigo-800">{current.settings.cycle === "calendar" ? "Calendar month: 1st to last day" : "Monthly period counted from the tuition start date"}. Fees and payment due date are shown below. Saved bills stay unchanged.</p>
      <Field label="Tuition assignment"><Select value={form.assignmentId} className={inputClass} onChange={(event) => change("assignmentId", event.target.value)} required><option value="">Select saved tuition / teacher</option>{current.assignments.map((assignment) => <option key={assignment.id} value={assignment.id}>{assignment.teacherName} · Tuition started {date(assignment.tuitionStart)} · {money(assignment.fee)}/{assignment.feeCycle}{assignment.endedAt ? " · Previous teacher" : ""}</option>)}</Select></Field>
      {selected && <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><h3 className="text-sm font-bold text-emerald-900">Fees fixed when tuition started</h3><dl className="mt-3 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-xs text-emerald-800">Student fee / {selected.feeCycle}</dt><dd className="mt-1 font-bold">{money(selected.fee)}</dd></div><div><dt className="text-xs text-emerald-800">Teacher payout / {selected.feeCycle}</dt><dd className="mt-1 font-bold">{money(selected.tutorFee)}</dd></div></dl><p className="mt-3 text-xs leading-5 text-emerald-800">Student fee GST: {selected.gstRate}% {selected.gstMode === "inclusive" ? "included in the agreed fee" : "added to the agreed fee"}. Tuition started {date(selected.tuitionStart)}. These saved rates calculate this period's fee and teacher payable automatically. A partial first month uses proportional calendar-day fees unless you select a special adjustment.</p></section>}
      {!current.assignments.length && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">No tuition with saved fee details. Start tuition and save parent/tutor fees in the student profile first.</p>}
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Billing month"><input type="month" className={inputClass} value={form.month} onChange={(event) => change("month", event.target.value)} required /></Field><Field label="Payment due date"><input type="date" className={inputClass} value={form.dueDate || preview?.dueDate || ""} onChange={(event) => change("dueDate", event.target.value)} /><span className="mt-1 block text-xs font-normal text-slate-500">Auto-set to due day {current.settings.due_day}. Change only if agreed with the parent.</span></Field></div>
      {preview && <p className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900"><strong>Fee period: {date(preview.periodStart)} – {date(preview.periodEnd)}</strong><br />Payment due: {date(preview.dueDate)}{preview.periodDays < preview.cycleDays && <span className="block">Partial month: {preview.periodDays} of {preview.cycleDays} days.</span>}</p>}
      {selected && !selected.active && <Field label="Last teaching date (required if no end date is saved)"><input type="date" className={inputClass} value={form.lastTeachingDate} onChange={(event) => change("lastTeachingDate", event.target.value)} required={!selected.endedAt} /></Field>}
      <details className="rounded-lg border border-slate-200 p-3"><summary className="cursor-pointer text-sm font-semibold text-slate-600">Special adjustment (optional)</summary><Field label="Period fee calculation"><Select className={inputClass} value={form.pricingRule} onChange={(event) => change("pricingRule", event.target.value)}>{selected?.feeCycle === "hourly" ? <option value="hours">Approved hours × hourly rate</option> : <><option value="prorata">Calendar days — proportional fee and payout</option><option value="full">Full agreed monthly fee and payout</option><option value="manual">Agreed period amounts / sessions</option></>}</Select></Field></details>
      {selected?.feeCycle === "hourly" && <Field label="Approved teaching hours"><input type="number" min="0.01" max="1000" step="0.01" className={inputClass} value={form.quantity} onChange={(event) => change("quantity", event.target.value)} required /></Field>}
      {(form.pricingRule === "manual" && selected?.feeCycle !== "hourly") && <div className="grid gap-4 sm:grid-cols-2"><Field label="Agreed period fee (₹)"><input type="number" min="0.01" step="0.01" className={inputClass} value={form.feeOverride} onChange={(event) => change("feeOverride", event.target.value)} required={form.pricingRule === "manual"} /></Field><Field label="Agreed tutor payout for period (₹)"><input type="number" min="0" step="0.01" className={inputClass} value={form.payoutOverride} onChange={(event) => change("payoutOverride", event.target.value)} required={form.pricingRule === "manual"} /></Field></div>}
      <Field label="Billing note"><textarea className={inputClass} rows="2" maxLength="1000" value={form.note} onChange={(event) => change("note", event.target.value)} placeholder="Agreed classes, partial period or other details" /></Field>
      {selected && <Field label="GST treatment for the student fee"><Select className={inputClass} value={form.gstMode || selected.gstMode} onChange={(event) => change("gstMode", event.target.value)}><option value="exclusive">Student fee + GST (added on top)</option><option value="inclusive">GST included in the fixed student fee</option></Select><span className="mt-1 block text-xs font-normal text-slate-500">Saved student fee agreement: {selected.gstMode === "inclusive" ? "GST included" : "Fee + GST"}. Changing this applies only to the student fee for this entry. Teacher payout is unchanged; no GST is added to or deducted from it.</span></Field>}
      {previewPending && <p role="status" className="text-sm text-slate-500">Calculating fee period and amounts…</p>}

    </>}
    {preview && <section className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4"><h3 className="font-bold text-slate-900">Check and confirm fee</h3><p className="text-sm">{preview.studentName} · {preview.teacherName}</p><p className="text-xs text-slate-600">{date(preview.periodStart)} – {date(preview.periodEnd)} · {preview.periodDays}/{preview.cycleDays} calendar days · Due {date(preview.dueDate)}</p>
      <dl className="grid grid-cols-2 gap-3 text-sm">{[["Student fee before GST", preview.baseFee], [`Student fee GST ${preview.gstRate}% (${preview.gstMode === "inclusive" ? "included" : "added"})`, preview.gstAmount], ["Student total to pay", preview.totalAmount], ["Teacher payout (no GST added or deducted)", preview.tutorPayable], ["Our commission (excluding GST)", preview.platformMargin]].map(([title, value]) => <div key={title}><dt className="text-xs text-slate-500">{title}</dt><dd className="mt-1 font-bold text-slate-900">{money(value)}</dd></div>)}</dl>
      <p className="text-xs text-slate-500">Student GST is shown separately above. The teacher receives the agreed period payout with no GST added or deducted. Confirm to save both amounts, then record payments.</p><button type="button" className={buttonClass} onClick={save} disabled={busy || previewPending}>Confirm fee entry</button>
    </section>}
    <ErrorText>{error}</ErrorText>
  </fieldset></form>;
}

export function PaymentForm({ type, bill, studentId: initialStudentId, onSuccess }) {
  const [studentId, setStudentId] = useState(initialStudentId || bill?.student_id || "");
  const [form, setForm] = useState({ amount: "", paymentDate: today(), mode: "upi", reference: "", note: "", allocate: true });
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const key = useRef(crypto.randomUUID());
  const change = (name, value) => { setForm((old) => ({ ...old, [name]: value })); key.current = crypto.randomUUID(); };
  const payout = type === "payout";
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const body = { ...form, idempotencyKey: key.current, studentId, billId: bill?.id };
      const { data } = payout ? await api.recordFinancePayout(bill.id, body) : await api.recordFinanceReceipt(body);
      onSuccess(data.message);
    } catch (err) { setError(getApiError(err, "Unable to save payment entry.")); } finally { setBusy(false); }
  };
  return <form onSubmit={submit}><fieldset disabled={busy} className="space-y-4 disabled:opacity-70">
    {!payout && <PartyPicker value={studentId} onChange={(value) => { setStudentId(value); key.current = crypto.randomUUID(); }} />}
    {bill && <p className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">{bill.bill_number}<br />{payout ? `${bill.teacher_name} · Pending payout: ${money(bill.payout_balance)}` : `${bill.student_name} · Bill balance: ${money(bill.balance)}`}</p>}
    {payout && <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">Pay the agreed teacher payout shown above. No GST is added to or deducted from this amount. GST on the student fee is tracked separately.</p>}
    <div className="grid gap-4 sm:grid-cols-2"><Field label={payout ? "Amount paid to teacher (₹)" : "Amount received from parent (₹)"}><input className={inputClass} type="number" min="0.01" max={payout ? bill.payout_balance : "9999999999.99"} step="0.01" value={form.amount} onChange={(event) => change("amount", event.target.value)} required /></Field><Field label="Actual payment date"><input className={inputClass} type="date" max={today()} value={form.paymentDate} onChange={(event) => change("paymentDate", event.target.value)} required /></Field></div>
    <Field label="Payment mode"><Select className={inputClass} value={form.mode} onChange={(event) => change("mode", event.target.value)}>{[["cash", "Cash"], ["upi", "UPI"], ["bank_transfer", "Bank transfer"], ["cheque", "Cleared cheque"], ["other", "Other"]].map(([value, title]) => <option key={value} value={value}>{title}</option>)}</Select></Field>
    <details className="rounded-lg border border-slate-200 p-3"><summary className="cursor-pointer text-sm font-semibold text-slate-600">Reference, note & advance options (optional)</summary><div className="mt-3 space-y-4"><Field label="Reference / UTR (optional)"><input className={inputClass} maxLength="120" value={form.reference} onChange={(event) => change("reference", event.target.value)} /></Field>
    {!payout && <><label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.allocate} onChange={(event) => change("allocate", event.target.checked)} />Apply to {bill ? "this bill" : "oldest outstanding bills"}</label><p className="text-xs leading-5 text-slate-500">Any unapplied amount stays as student advance. No bill is marked paid until a received payment is allocated. Record only money actually received; cheques should be cleared first.</p></>}
    {payout && <p className="text-xs text-slate-500">This records a completed payout; it does not send money. Parent collection and tutor payout are tracked separately.</p>}
    <Field label="Note"><textarea className={inputClass} maxLength="1000" rows="2" value={form.note} onChange={(event) => change("note", event.target.value)} /></Field>
    </div></details>
    <ErrorText>{error}</ErrorText><button className={buttonClass} disabled={busy || (!payout && !studentId)}>{busy ? "Saving…" : payout ? "Record payout" : "Record received payment"}</button>
  </fieldset></form>;
}

export function SettingsForm({ studentId, settings, onSuccess }) {
  const [form, setForm] = useState({ cycle: settings.cycle, dueDay: settings.due_day, partialRule: settings.partial_rule });
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const change = (name, value) => setForm((old) => ({ ...old, [name]: value }));
  const submit = async (event) => { event.preventDefault(); setBusy(true); try { const { data } = await api.saveFinanceSettings(studentId, form); onSuccess(data.message); } catch (err) { setError(getApiError(err, "Unable to save settings.")); } finally { setBusy(false); } };
  return <form onSubmit={submit}><fieldset disabled={busy} className="space-y-4"><Field label="Billing cycle"><Select className={inputClass} value={form.cycle} onChange={(event) => change("cycle", event.target.value)}><option value="calendar">Calendar month (1st–last day)</option><option value="anniversary">Tuition start-date anniversary</option></Select></Field><Field label="Payment due day (1–31)"><input className={inputClass} type="number" min="1" max="31" value={form.dueDay} onChange={(event) => change("dueDay", event.target.value)} required /></Field><Field label="Partial-period fee rule"><Select className={inputClass} value={form.partialRule} onChange={(event) => change("partialRule", event.target.value)}><option value="prorata">Suggest proportional calendar-day fee and payout</option><option value="manual">Require agreed manual fee and tutor payout</option></Select></Field><p className="text-xs leading-5 text-slate-500">Days absent from short months are clamped to the last day. A due day before the teaching period starts moves to the next month. Existing bills stay unchanged.</p><ErrorText>{error}</ErrorText><button className={buttonClass} disabled={busy}>{busy ? "Saving…" : "Save billing setup"}</button></fieldset></form>;
}

export function AdjustmentForm({ bill, onSuccess }) {
  const [form, setForm] = useState({ kind: "credit", baseAmount: "", reason: "" }); const key = useRef(crypto.randomUUID());
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const change = (name, value) => { setForm((old) => ({ ...old, [name]: value })); key.current = crypto.randomUUID(); };
  const submit = async (event) => { event.preventDefault(); setBusy(true); try { const { data } = await api.adjustFinanceBill(bill.id, { ...form, idempotencyKey: key.current }); onSuccess(data.message); } catch (err) { setError(getApiError(err, "Unable to add adjustment.")); } finally { setBusy(false); } };
  return <form onSubmit={submit}><fieldset disabled={busy} className="space-y-4"><p className="text-sm">{bill.bill_number} · Current balance {money(bill.balance)}</p><Field label="Adjustment"><Select className={inputClass} value={form.kind} onChange={(event) => change("kind", event.target.value)}><option value="credit">Credit — reduce parent bill</option><option value="debit">Debit — increase parent bill</option></Select></Field><Field label="Amount before GST (₹)"><input className={inputClass} type="number" min="0.01" step="0.01" value={form.baseAmount} onChange={(event) => change("baseAmount", event.target.value)} required /></Field><p className="text-xs text-slate-500">GST at the bill's saved {bill.gst_rate}% rate is calculated on this adjustment. Tutor payable stays unchanged. Credits cannot exceed the unpaid balance.</p><Field label="Reason"><textarea className={inputClass} minLength="3" maxLength="500" value={form.reason} onChange={(event) => change("reason", event.target.value)} required /></Field><ErrorText>{error}</ErrorText><button className={buttonClass} disabled={busy}>{busy ? "Saving…" : "Record adjustment"}</button></fieldset></form>;
}
export function ReasonForm({ panel, onSuccess }) {
  const [reason, setReason] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const submit = async (event) => { event.preventDefault(); setBusy(true); try { const { data } = panel.type === "void" ? await api.voidFinanceBill(panel.id, { reason }) : await api.reverseFinanceTransaction(panel.kind, panel.id, { reason }); onSuccess(data.message); } catch (err) { setError(getApiError(err, "Unable to update record.")); } finally { setBusy(false); } };
  return <form onSubmit={submit} className="space-y-4"><p className="text-sm leading-6 text-slate-600">{panel.type === "void" ? "Deleting cancels this fee and removes it from pending totals. The original stays in history. Delete any active payments and teacher payouts first." : "Deleting removes this payment from paid totals and recalculates the pending amount. The original stays in history. This does not refund money."}</p><Field label="Reason"><textarea className={inputClass} minLength="3" maxLength="500" value={reason} onChange={(event) => setReason(event.target.value)} required disabled={busy} /></Field><ErrorText>{error}</ErrorText><button className={buttonClass} disabled={busy}>{busy ? "Saving…" : panel.type === "void" ? "Delete fee entry" : "Delete payment"}</button></form>;
}

export function TeacherPaymentForm({ teacherId, onSuccess, open }) {
  const [ledger, setLedger] = useState(null);
  const [billId, setBillId] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api.getFinanceLedger("teacher", teacherId, { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      setLedger(data.ledger);
      const pending = data.ledger.bills.filter((bill) => bill.status === "issued" && Number(bill.payout_balance) > 0);
      if (pending.length === 1) setBillId(pending[0].id);
    }).catch((err) => { if (!controller.signal.aborted) setError(getApiError(err, "Unable to load teacher payments.")); });
    return () => controller.abort();
  }, [teacherId]);
  if (error) return <ErrorText>{error}</ErrorText>;
  if (!ledger) return <p role="status" className="text-sm text-slate-500">Loading teacher payments…</p>;
  const pending = ledger.bills.filter((bill) => bill.status === "issued" && Number(bill.payout_balance) > 0);
  const selected = pending.find((bill) => bill.id === billId);
  const drafts = ledger.bills.filter((bill) => bill.status === "draft");
  return <div className="space-y-5"><div className="rounded-xl bg-indigo-50 p-4"><h3 className="font-bold text-indigo-900">{ledger.profile.name}</h3><p className="mt-2 text-sm text-indigo-800">Total paid: {money(ledger.totals.payoutPaid)} · Pending: {money(ledger.totals.payoutPending)}</p></div>
    {pending.length > 0 ? <><Field label="Paying for which student / month?"><Select className={inputClass} value={billId} onChange={(event) => setBillId(event.target.value)} required><option value="">Select fee entry</option>{pending.map((bill) => <option key={bill.id} value={bill.id}>{bill.student_name} · {date(bill.period_start)} – {date(bill.period_end)} · Pending {money(bill.payout_balance)}</option>)}</Select></Field>{selected && <PaymentForm key={selected.id} type="payout" bill={selected} onSuccess={onSuccess} />}</> : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">{ledger.bills.some((bill) => bill.status === "issued") ? "All confirmed teacher dues are paid. Add the next student fee entry when due." : "Add and confirm a student fee entry first to set this teacher's payable amount."}</p>}
    {drafts.length > 0 && <section className="space-y-2"><p className="text-sm text-amber-800">These older drafts need confirmation before payment:</p>{drafts.map((bill) => <button key={bill.id} type="button" className="block text-left text-sm font-semibold text-indigo-700 underline" onClick={() => open({ type: "bill", id: bill.id })}>{bill.student_name} · {date(bill.period_start)} · Review and confirm</button>)}</section>}
    <button type="button" className="text-sm font-semibold text-indigo-700 underline" onClick={() => open({ type: "createBill" })}>+ Prepare monthly fee</button>
  </div>;
}

export function EditFinanceForm({ panel, onSuccess }) {
  const [record, setRecord] = useState(null), [form, setForm] = useState(null);
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const key = useRef(crypto.randomUUID()); const bill = panel.type === "editBill";
  useEffect(() => {
    const controller = new AbortController();
    const request = bill ? api.getFinanceBill(panel.id, { signal: controller.signal }) : api.getFinanceTransaction(panel.kind, panel.id, { signal: controller.signal });
    request.then(({ data }) => {
      if (controller.signal.aborted) return;
      const entry = bill ? data.bill : data.transaction; setRecord(entry);
      setForm(bill ? { baseFee: entry.base_fee, tutorPayable: entry.tutor_payable, dueDate: String(entry.due_date).slice(0, 10), reason: "" } : { amount: entry.amount, paymentDate: String(entry.payment_date).slice(0, 10), mode: entry.mode, reference: entry.reference || "", note: entry.note || "", reason: "" });
    }).catch((err) => { if (!controller.signal.aborted) setError(getApiError(err, "Unable to load entry.")); });
    return () => controller.abort();
  }, [bill, panel.id, panel.kind]);
  const change = (name, value) => { setForm((old) => ({ ...old, [name]: value })); key.current = crypto.randomUUID(); };
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const body = { ...form, idempotencyKey: key.current };
      const { data } = bill ? await api.editFinanceBill(panel.id, body) : await api.editFinanceTransaction(panel.kind, panel.id, body);
      onSuccess(data.message);
    } catch (err) { setError(getApiError(err, "Unable to edit entry.")); } finally { setBusy(false); }
  };
  if (!form) return error ? <ErrorText>{error}</ErrorText> : <p role="status">Loading entry…</p>;
  const blocked = bill && (Number(record.paid_amount) > 0 || Number(record.payout_paid) > 0 || Number(record.adjustment_total) !== 0);
  return <form onSubmit={submit}><fieldset disabled={busy || blocked} className="space-y-4"><p className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">{record.bill_number || record.number}<br />Edits save a corrected entry and keep the original in history.{!bill && panel.kind === "receipt" && " The corrected payment is applied to this student's oldest pending fees; any excess remains as advance."}</p>
    {blocked && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">This fee already has payments or adjustments. Delete the recorded payments first, or use Add credit / debit in fee details to adjust the student balance.</p>}
    {bill ? <><Field label="Student tuition before GST (₹)"><input className={inputClass} type="number" min="0.01" step="0.01" value={form.baseFee} onChange={(event) => change("baseFee", event.target.value)} required /></Field><p className="text-xs text-slate-500">GST is recalculated at the saved {record.gst_rate}% rate.</p><Field label="Teacher payable (₹)"><input className={inputClass} type="number" min="0" step="0.01" value={form.tutorPayable} onChange={(event) => change("tutorPayable", event.target.value)} required /></Field><Field label="Due date"><input className={inputClass} type="date" value={form.dueDate} onChange={(event) => change("dueDate", event.target.value)} required /></Field></> : <><Field label="Correct payment amount (₹)"><input className={inputClass} type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => change("amount", event.target.value)} required /></Field><Field label="Payment date"><input className={inputClass} type="date" max={today()} value={form.paymentDate} onChange={(event) => change("paymentDate", event.target.value)} required /></Field><Field label="Payment mode"><Select className={inputClass} value={form.mode} onChange={(event) => change("mode", event.target.value)}>{[["cash", "Cash"], ["upi", "UPI"], ["bank_transfer", "Bank transfer"], ["cheque", "Cleared cheque"], ["other", "Other"]].map(([value, title]) => <option key={value} value={value}>{title}</option>)}</Select></Field><Field label="Reference / UTR"><input className={inputClass} maxLength="120" value={form.reference} onChange={(event) => change("reference", event.target.value)} /></Field></>}
    <Field label="Reason for edit"><textarea className={inputClass} minLength="3" maxLength="500" value={form.reason} onChange={(event) => change("reason", event.target.value)} required /></Field><ErrorText>{error}</ErrorText><button className={buttonClass} disabled={busy || blocked}>{busy ? "Saving…" : "Save changes"}</button>
  </fieldset></form>;
}

export function DeleteStudentLedgerForm({ studentId, role = "student", onSuccess }) {
  const [ledger, setLedger] = useState(null), [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api.getFinanceLedger(role, studentId, { signal: controller.signal }).then(({ data }) => { if (!controller.signal.aborted) setLedger(data.ledger); }).catch((err) => { if (!controller.signal.aborted) setError(getApiError(err, "Unable to load student records.")); });
    return () => controller.abort();
  }, [studentId, role]);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try { const { data } = await (role === "teacher" ? api.deleteTeacherFinance : api.deleteStudentFinance)(studentId, { reason, confirm: confirmed }); onSuccess(data.message); }
    catch (err) { setError(getApiError(err, "Unable to delete financial records.")); } finally { setBusy(false); }
  };
  return <form onSubmit={submit}><fieldset disabled={busy} className="space-y-4">{ledger && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-900"><strong>{ledger.profile.name} · {ledger.profile.public_id}</strong><p>{role === "teacher" ? "Cancels all linked fee periods and teacher payouts. Student fee totals will also decrease. If a student payment is linked, delete/reverse that payment first in Payment history." : "Deletes ALL fee periods, student payments and linked teacher payouts for this student from active totals."} The row will disappear from the main list.</p><p className="mt-2">{ledger.bills.filter((bill) => bill.status !== "void").length} active fee entries · Received {money(ledger.totals.received || 0)} · Teacher paid {money(ledger.totals.payoutPaid)}</p><p className="mt-2">The student/teacher profiles remain unchanged. History stays available under Show deleted financial rows. This does not refund or transfer money.</p></div>}<Field label="Reason for deletion"><textarea className={inputClass} minLength="3" maxLength="500" value={reason} onChange={(event) => setReason(event.target.value)} required /></Field><label className="flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" className="mt-1" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} required />I confirm cancellation of all financial records for this {role}.</label><ErrorText>{error}</ErrorText><button className={buttonClass} disabled={!ledger || !confirmed || busy}>{busy ? "Deleting…" : `Delete ${role} financial records`}</button></fieldset></form>;
}
