import { useEffect, useState } from "react";
import DataTable from "../../components/admin/DataTable.jsx";
import AdminDrawer from "../../components/admin/AdminDrawer.jsx";
import Select from "../../components/ui/Select.jsx";
import { getApiError } from "../../services/api.js";
import { getFinanceOverview, listFinanceRecords } from "../../features/finance/api.js";
import { billColumns, partyColumns, transactionColumns } from "../../features/finance/components/financeColumns.jsx";
import { BillForm, PaymentForm, SettingsForm, AdjustmentForm, ReasonForm, DeleteStudentLedgerForm, EditFinanceForm, TeacherPaymentForm } from "../../features/finance/components/FinanceForms.jsx";
import { LedgerDetail, BillDetail, TransactionDetail } from "../../features/finance/components/FinanceDetails.jsx";
import { money, today, label, inputClass, buttonClass, secondaryClass } from "../../features/finance/format.js";

const tabs = [["students", "Fees & payments"], ["teachers", "Teacher payments"], ["bills", "Fee history"], ["transactions", "Payment history"]];
const titles = { student: "Student fee ledger", teacher: "Teacher payment history", teacherPayment: "Record teacher payment", bill: "Bill details", createBill: "Prepare fee from saved tuition", receipt: "Record parent payment", payout: "Record teacher payout", settings: "Student billing setup", adjustment: "Bill adjustment", deleteTeacherLedger: "Delete teacher financial records", deleteStudentLedger: "Delete student financial records", void: "Delete fee entry", reverse: "Delete payment", editBill: "Edit fee entry", editTransaction: "Edit payment", transaction: "Transaction details" };
const FinancialManagement = () => {
  const [includeArchived, setIncludeArchived] = useState(false);
  const [tab, setTab] = useState("students"), [month, setMonth] = useState(today().slice(0, 7)), [status, setStatus] = useState("");
  const [overview, setOverview] = useState(null), [data, setData] = useState({ items: [], pagination: { total: 0 } });
  const [search, setSearch] = useState(""), [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 }), [sorting, setSorting] = useState([]);
  const [loading, setLoading] = useState(true), [error, setError] = useState(""), [summaryError, setSummaryError] = useState(""), [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0), [stack, setStack] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    getFinanceOverview(month || today().slice(0, 7), { signal: controller.signal }).then(({ data: result }) => { setOverview(result.overview); setSummaryError(""); }).catch((err) => { if (!controller.signal.aborted) setSummaryError(getApiError(err, "Unable to load financial overview.")); });
    return () => controller.abort();
  }, [month, version]);
  useEffect(() => {
    const controller = new AbortController(); const timer = setTimeout(() => {
      setLoading(true); setError("");
      listFinanceRecords(tab, { page: pagination.pageIndex + 1, limit: pagination.pageSize, includeArchived, search, month: ["bills", "transactions"].includes(tab) ? month || undefined : undefined, status: tab === "bills" ? status || undefined : undefined }, { signal: controller.signal })
        .then(({ data: result }) => { if (!controller.signal.aborted) setData(result); })
        .catch((err) => { if (!controller.signal.aborted) setError(getApiError(err, "Unable to load financial records.")); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, search ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [tab, month, status, search, pagination, version, includeArchived]);
  const open = (panel) => setStack((current) => [...current, { ...panel, key: crypto.randomUUID() }]);
  const refresh = (message) => { setVersion((old) => old + 1); if (message) setNotice(message); };
  const success = (message) => { refresh(message); setStack((current) => current.slice(0, -1)); };
  const resetPage = () => setPagination((old) => ({ ...old, pageIndex: 0 }));
  const columns = tab === "bills" ? billColumns(open) : tab === "transactions" ? transactionColumns(open) : partyColumns(tab === "students" ? "student" : "teacher", open);
  const panel = stack.at(-1);
  const periodMatches = overview?.month === (month || today().slice(0, 7));
  const metrics = [["Parent payments received", "collected", "Received during selected month"], ["Student fees pending", "outstanding", "All periods"], ["Teacher payments made", "payout_paid", "Paid during selected month"], ["Teacher payments pending", "payout_pending", "All periods"], ["Our commission", "platform_margin", "Selected month: tuition fee excluding GST minus teacher payable"], ["GST on fees", "gst", "Selected month; kept separate from commission"]];
  const extraMetrics = [["Total fees billed", "billed"], ["Overdue student fees", "overdue"], ["Student advances", "advances"], ["Platform margin before expenses / GST", "platform_margin"]];
  return <div className="space-y-5">
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-bold text-slate-950">Financial Management</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">See student fee + GST, money received, teacher payments and your commission together. Use the saved tuition fees and record payments as they happen.</p></div><div className="flex flex-wrap gap-2"><button className={secondaryClass} onClick={() => open({ type: "createBill" })}>+ Set month’s fee</button><button className={buttonClass} onClick={() => open({ type: "receipt" })}>Student paid</button></div></div>
      <div className="mt-5 flex flex-wrap items-end gap-3"><label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Reporting month<input className={inputClass} type="month" value={month} onChange={(event) => { setMonth(event.target.value); resetPage(); }} /></label><button className={secondaryClass} onClick={() => { setMonth(""); resetPage(); }}>All bill / transaction periods</button><button className={secondaryClass} onClick={() => refresh()}>Refresh records</button></div><p className="mt-2 text-xs leading-5 text-slate-500">{month ? `Monthly figures: ${month}.` : "Overview uses the current month; lists show all periods."} Outstanding, overdue and pending payout are all-time balances. Collection is not platform revenue.</p>
    </section>
    <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm leading-6 text-indigo-900"><strong>Set month’s fee</strong> once using the rates fixed at tuition start. Then use <strong>Student paid</strong> when money is received and <strong>Teacher paid</strong> when money is paid out. Partial payments are allowed; remaining amounts update automatically.</div>
    {summaryError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{summaryError}</p>}
    <section aria-label="Financial overview" className="grid grid-cols-2 gap-3 xl:grid-cols-3">{metrics.map(([title, key, description]) => <div key={key} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-semibold text-slate-500">{title}</p><p className="mt-2 break-words text-xl font-black text-slate-950 sm:text-2xl">{periodMatches ? money(overview[key]) : "…"}</p><p className="mt-2 text-[11px] leading-5 text-slate-500">{description}</p></div>)}</section>
    <details className="rounded-xl border border-slate-200 bg-white p-4"><summary className="cursor-pointer text-sm font-semibold text-slate-600">More financial details</summary><dl className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-4">{extraMetrics.map(([title, key]) => <div key={key}><dt className="text-xs text-slate-500">{title}</dt><dd className="mt-1 font-bold">{periodMatches ? money(overview[key]) : "…"}</dd></div>)}</dl><p className="mt-3 text-xs text-slate-500">Billed fees and margin use the reporting month. Overdue fees and advances include all periods. Platform margin is the billed base tuition less teacher payable, before operating expenses.</p></details>
    <section className="min-w-0 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:p-6"><nav aria-label="Financial views" className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">{tabs.map(([value, title]) => <button type="button" key={value} onClick={() => { setTab(value); setSearch(""); setStatus(""); resetPage(); }} aria-current={tab === value ? "page" : undefined} className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === value ? "bg-indigo-600 text-white" : "bg-slate-50 text-slate-600 hover:bg-indigo-50"}`}>{title}</button>)}</nav>
      <p className="mt-4 text-xs text-slate-500">{["students", "teachers"].includes(tab) ? "Each row shows all confirmed periods. Fixed rates are reference amounts; use Set month’s fee to include a new period in totals. View shows details, Edit changes entries, and Delete cancels a selected entry." : "Open an entry to check amounts and payment history."}</p>
      {["students", "teachers"].includes(tab) && <label className="my-3 flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={includeArchived} onChange={(event) => { setIncludeArchived(event.target.checked); resetPage(); }} />Show deleted financial rows (audit history)</label>}
      <DataTable columns={columns} data={data.items} totalRows={data.pagination.total} pagination={pagination} onPaginationChange={setPagination} sorting={sorting} onSortingChange={setSorting} search={search} onSearchChange={(value) => { setSearch(value); resetPage(); }} loading={loading} error={error} emptyMessage="No financial records match this view." searchPlaceholder="Search name, public ID, bill or reference…" filters={tab === "bills" && <label className="block min-w-44 text-xs font-semibold uppercase text-slate-500">Bill status<Select className={inputClass} value={status} onChange={(event) => { setStatus(event.target.value); resetPage(); }}><option value="">All statuses</option>{["draft", "unpaid", "partially_paid", "paid", "overdue", "void"].map((value) => <option key={value} value={value}>{label(value)}</option>)}</Select></label>} />
    </section>
    <AdminDrawer open={Boolean(panel)} title={panel?.mode && ["student", "teacher"].includes(panel.type) ? `${label(panel.mode)} ${panel.type} financial entries` : titles[panel?.type] || "Financial record"} description="Review fees and maintain a complete payment history." onClose={() => setStack([])}>
      {stack.length > 1 && <button className={`${secondaryClass} mb-4`} onClick={() => setStack((current) => current.slice(0, -1))}>← Back</button>}
      {panel && <div key={panel.key}>
        {["student", "teacher"].includes(panel.type) && <LedgerDetail panel={panel} version={version} open={open} refresh={refresh} />}
        {panel.type === "bill" && <BillDetail panel={panel} version={version} open={open} refresh={refresh} />}
        {panel.type === "transaction" && <TransactionDetail panel={panel} version={version} open={open} />}
        {panel.type === "createBill" && <BillForm studentId={panel.studentId} onSuccess={success} />}
        {["receipt", "payout"].includes(panel.type) && <PaymentForm type={panel.type} bill={panel.bill} studentId={panel.studentId} onSuccess={success} />}
        {["editBill", "editTransaction"].includes(panel.type) && <EditFinanceForm panel={panel} onSuccess={success} />}
        {["deleteStudentLedger", "deleteTeacherLedger"].includes(panel.type) && <DeleteStudentLedgerForm role={panel.type === "deleteTeacherLedger" ? "teacher" : "student"} studentId={panel.id} onSuccess={(message) => { refresh(message); setStack([]); }} />}
        {panel.type === "teacherPayment" && <TeacherPaymentForm teacherId={panel.id} onSuccess={success} open={open} />}
        {panel.type === "settings" && <SettingsForm studentId={panel.studentId} settings={panel.settings} onSuccess={success} />}
        {panel.type === "adjustment" && <AdjustmentForm bill={panel.bill} onSuccess={success} />}
        {["reverse", "void"].includes(panel.type) && <ReasonForm panel={panel} onSuccess={success} />}
      </div>}
    </AdminDrawer>
    {notice && <div role="status" className="fixed bottom-5 left-3 right-3 z-[60] flex items-center justify-between gap-4 rounded-lg bg-emerald-700 px-4 py-3 text-sm text-white shadow-xl sm:left-auto sm:right-5 sm:max-w-md"><span>{notice}</span><button type="button" aria-label="Dismiss notification" onClick={() => setNotice("")}>×</button></div>}
  </div>;
};
export default FinancialManagement;
