import { money, date, label } from "../../finance/format.js";

const Amount = ({ title, value }) => <div className="rounded-xl bg-slate-50 p-3 sm:p-4"><dt className="text-xs font-semibold text-slate-500">{title}</dt><dd className="mt-2 text-lg font-bold text-slate-950 sm:text-xl">{money(value)}</dd></div>;

export default function PortalFees({ teacher, finance, assignments }) {
  const terms = assignments.filter((assignment) => assignment.active && (teacher ? assignment.tutorFee != null : assignment.agreedFee != null));
  const totals = finance?.totals;
  const bills = finance?.bills || [];
  return <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
    <h2 className="text-lg font-bold text-slate-950">{teacher ? "Your teaching fees" : "Your tuition fees"}</h2>
    <p className="mt-1 text-sm text-slate-500">{teacher ? "Your agreed payout and payments recorded by the admin. No GST is added to or deducted from your payout." : "Your confirmed tuition fees, student GST and recorded payments."}</p>
    {terms.length > 0 && <div className="mt-4 grid gap-3 lg:grid-cols-2">{terms.map((assignment) => <div key={assignment._id} className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
      <p className="text-sm font-semibold text-indigo-950">{(teacher ? assignment.studentEnquiryId : assignment.tutorId)?.fullName || "Tuition assignment"}</p>
      <p className="mt-2 text-lg font-bold text-indigo-950">{money(teacher ? assignment.tutorFee : assignment.parentTotal ?? assignment.agreedFee)} <span className="text-xs font-medium">/ {assignment.feeCycle === "hourly" ? "hour" : "month"}</span></p>
      <p className="mt-1 text-xs leading-5 text-indigo-800">{teacher ? "Agreed teacher payout" : assignment.parentTotal != null ? `Student fee including GST (${Number(assignment.gstRate || 0)}%)` : `Agreed student fee (${assignment.gstMode === "inclusive" ? "GST included" : "before GST"})`}. Confirmed period amounts appear below; partial months may differ.</p>
    </div>)}</div>}
    {totals && <dl className={`mt-4 grid grid-cols-2 gap-3 ${teacher ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
      <Amount title={teacher ? "Confirmed payout" : "Confirmed fees (including GST)"} value={teacher ? totals.payable : totals.billed} />
      <Amount title={teacher ? "Paid to you" : "Paid toward fees"} value={totals.paid} />
      <Amount title={teacher ? "Pending payout" : "Pending fees"} value={totals.pending} />
      {!teacher && <Amount title="Advance credit" value={totals.advance} />}
    </dl>}
    {!finance ? <p className="mt-4 text-sm text-slate-500">Fee summary is currently unavailable.</p> : !bills.length ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No confirmed fee entries yet. Period totals will appear after the admin confirms a fee entry.</p> : <div className="mt-5 max-h-[32rem] overflow-auto rounded-xl border border-slate-200">
      <table className="w-full text-left text-sm"><caption className="sr-only">{teacher ? "Your confirmed teaching payouts" : "Your confirmed tuition fees"}</caption><thead className="bg-slate-50 text-xs text-slate-600"><tr>{["Fee period", teacher ? "Student" : "Teacher", ...(!teacher ? ["Tuition before GST", "Student GST"] : []), teacher ? "Your payout" : "Total fee", "Paid", "Pending", "Status"].map((title) => <th key={title} scope="col" className="whitespace-nowrap px-4 py-3">{title}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">{bills.map((bill) => <tr key={bill.id}>
          <td className="whitespace-nowrap px-4 py-3"><p className="font-semibold text-slate-900">{date(bill.periodStart)} – {date(bill.periodEnd)}</p><p className="mt-1 text-xs text-slate-500">{bill.number}{!teacher && ` · Due ${date(bill.dueDate)}`}</p></td>
          <td className="px-4 py-3 text-slate-700">{teacher ? bill.studentName : bill.teacherName}</td>
          {!teacher && <><td className="whitespace-nowrap px-4 py-3">{money(bill.baseFee)}</td><td className="whitespace-nowrap px-4 py-3">{money(bill.gstAmount)} <span className="text-xs text-slate-500">({Number(bill.gstRate)}%)</span></td></>}
          <td className="whitespace-nowrap px-4 py-3 font-semibold">{money(bill.total)}</td><td className="whitespace-nowrap px-4 py-3">{money(bill.paid)}</td><td className="whitespace-nowrap px-4 py-3 font-semibold">{money(bill.pending)}</td>
          <td className="whitespace-nowrap px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${bill.status === "paid" ? "bg-emerald-50 text-emerald-800" : bill.status === "overdue" ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-800"}`}>{label(bill.status)}</span></td>
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
