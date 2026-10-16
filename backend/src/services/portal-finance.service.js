import { withTransaction } from "../config/db.js";
import { studentBills, teacherBills, receiptsForStudent, ledgerTotals } from "../models/finance.model.js";
import { paise, rupees } from "./finance-calculation.service.js";

const adjustedAmount = (base, delta = 0) => rupees(paise(base) + (delta < 0 ? -paise(-delta) : paise(delta)));

// Allowlist each role's financial fields before returning data to the portal.
// Draft and cancelled fees are admin records and never count as portal dues.
export const getPortalFinance = async (role, profileId) => {
  if (!["student", "teacher"].includes(role)) { const error = new Error("Invalid portal role."); error.status = 403; throw error; }
  return withTransaction(async (connection) => {
    const student = role === "student";
    const bills = (await (student ? studentBills : teacherBills)(profileId, connection)).filter((bill) => bill.status === "issued");
    const receipts = student ? await receiptsForStudent(profileId, connection) : [];
    const totals = ledgerTotals(bills, receipts);
    return {
      totals: student
        ? { billed: totals.billed, paid: totals.paid, pending: totals.outstanding, advance: totals.advance }
        : { payable: totals.tutorPayable, paid: totals.payoutPaid, pending: totals.payoutPending },
      bills: bills.map((bill) => ({
        id: bill.id, number: bill.bill_number, periodStart: bill.period_start, periodEnd: bill.period_end,
        ...(student ? {
          teacherName: bill.teacher_name, dueDate: bill.due_date,
          baseFee: adjustedAmount(bill.base_fee, bill.adjustment_base),
          gstRate: bill.gst_rate,
          gstAmount: adjustedAmount(bill.gst_amount, bill.adjustment_gst),
          total: bill.net_total, paid: bill.paid_amount, pending: bill.balance, status: bill.payment_status,
        } : {
          studentName: bill.student_name, total: bill.tutor_payable, paid: bill.payout_paid, pending: bill.payout_balance,
          status: Number(bill.payout_balance) === 0 ? "paid" : Number(bill.payout_paid) > 0 ? "partially_paid" : "unpaid",
        }),
      })),
    };
  });
};
