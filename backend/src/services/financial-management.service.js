import crypto from "node:crypto";
import { withTransaction } from "../config/db.js";
import * as model from "../models/finance.model.js";
import { newId, isValidId } from "../utils/database.js";
import { billingPreview, dateOnly, fail, paise, rupees, taxBreakdown, todayInIndia, validDate } from "./finance-calculation.service.js";

const transaction = (work) => withTransaction(work, { isolationLevel: "READ COMMITTED" });
const hash = (value) => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const validId = (id) => { if (!isValidId(id)) fail("Select a valid record."); return id; };
const text = (value, max = 1000) => { if (value != null && typeof value !== "string") fail("Notes and references must be text."); const clean = String(value || "").trim(); if (clean.length > max) fail(`Text cannot exceed ${max} characters.`); return clean; };
const reasonFor = (value) => { const reason = text(value, 500); if (reason.length < 3) fail("Enter a reason of at least three characters."); return reason; };
const keyFor = (key) => { if (typeof key !== "string" || !/^[a-zA-Z0-9_-]{8,80}$/.test(key)) fail("A valid submission key is required."); return key; };
const repeated = async (kind, key, requestHash, connection) => {
  const existing = await model.recordByKey(kind, key, connection);
  if (existing && existing.request_hash !== requestHash) fail("This submission key was already used for different details. Start a new entry.", 409);
  return existing;
};
const numberFor = (prefix, id) => `${prefix}-${todayInIndia().replaceAll("-", "")}-${id.slice(-12).toUpperCase()}`;
const requireStudentLock = async (id, connection) => { if (!(await model.lockStudent(validId(id), connection))) fail("Student not found.", 404); };
const sourceBill = async (id, connection) => { const bill = await model.getBill(validId(id), connection); if (!bill) fail("Bill not found.", 404); return bill; };
const issuedBill = (bill) => { if (bill.status !== "issued") fail("Issue the bill before recording payments, payouts or adjustments.", 409); };

export const previewBill = async (input, connection) => {
  const assignment = await model.assignmentForBilling(validId(input.assignmentId), connection);
  if (!assignment) fail("Assignment not found.", 404);
  const settings = await model.billingSettings(assignment.student_enquiry_id, connection);
  if (input.gstMode != null && !["inclusive", "exclusive"].includes(input.gstMode)) fail("Select a valid GST treatment.");
  const preview = billingPreview(input.gstMode ? { ...assignment, gst_mode: input.gstMode } : assignment, settings, input);
  return { ...preview, note: text(input.note), previewToken: hash(preview) };
};
export const createBill = async (input, actor) => {
  const key = keyFor(input.idempotencyKey), requestHash = hash({ assignmentId: input.assignmentId, month: input.month, lastTeachingDate: input.lastTeachingDate || null, dueDate: input.dueDate || null, pricingRule: input.pricingRule || null, feeOverride: input.feeOverride || null, payoutOverride: input.payoutOverride ?? null, quantity: input.quantity || null, ...(input.gstMode ? { gstMode: input.gstMode } : {}), note: text(input.note), ...(input.issueNow === true ? { issueNow: true } : {}) });
  return transaction(async (connection) => {
    const assignment = await model.assignmentForBilling(validId(input.assignmentId), connection);
    if (!assignment) fail("Assignment not found.", 404);
    await requireStudentLock(assignment.student_enquiry_id, connection);
    const existing = await repeated("bill", key, requestHash, connection);
    if (existing) return model.getBill(existing.id, connection);
    await model.lockAssignment(input.assignmentId, connection);
    const preview = await previewBill(input, connection);
    if (input.previewToken !== preview.previewToken) fail("Billing details have changed. Preview the bill again before saving.", 409);
    if (await model.overlappingBill(preview.studentId, preview.periodStart, preview.periodEnd, connection)) fail("A non-void bill already covers this student and teaching period. Review the existing bill before creating another, including after a teacher change.", 409);
    await model.restoreStudentLedger(preview.studentId, connection);
    await model.restoreTeacherLedger(preview.teacherId, connection);
    const id = newId();
    await model.insertRecord("bill", { id, bill_number: numberFor("BILL", id), student_id: preview.studentId, teacher_id: preview.teacherId, assignment_id: preview.assignmentId,
      student_name: preview.studentName, student_code: preview.studentCode, teacher_name: preview.teacherName, teacher_code: preview.teacherCode,
      period_start: preview.periodStart, period_end: preview.periodEnd, due_date: preview.dueDate, pricing_rule: preview.pricingRule, quantity: preview.quantity,
      agreed_fee: preview.agreedFee, gst_rate: preview.gstRate, gst_mode: preview.gstMode, base_fee: preview.baseFee, gst_amount: preview.gstAmount, total_amount: preview.totalAmount, tutor_payable: preview.tutorPayable,
      ...(input.issueNow === true ? { status: "issued", issued_by: actor, issued_at: new Date() } : {}),
      note: preview.note, created_by: actor, idempotency_key: key, request_hash: requestHash }, connection);
    return model.getBill(id, connection);
  });
};
export const changeBillStatus = async (id, action, input, actor) => transaction(async (connection) => {
  let bill = await sourceBill(id, connection); await requireStudentLock(bill.student_id, connection); bill = await sourceBill(id, connection);
  if (action === "issue") {
    if (bill.status === "issued") return bill;
    if (bill.status !== "draft") fail("Only a draft bill can be issued.", 409);
    await model.updateRecord("bill", id, { status: "issued", issued_by: actor, issued_at: new Date() }, connection);
  } else {
    const reason = reasonFor(input.reason);
    if (bill.status === "void") return bill;
    if (paise(bill.paid_amount) > 0n || paise(bill.payout_paid) > 0n) fail("Reverse the recorded payments and payouts before voiding this bill.", 409);
    await model.updateRecord("bill", id, { status: "void", voided_by: actor, voided_at: new Date(), void_reason: reason }, connection);
  }
  return model.getBill(id, connection);
});
export const updateBillingSettings = async (studentId, input, actor) => {
  const dueDay = Number(input.dueDay);
  if (!["calendar", "anniversary"].includes(input.cycle) || !["prorata", "manual"].includes(input.partialRule) || !Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) fail("Select a valid billing cycle, partial-period rule and due day (1–31).");
  return transaction(async (connection) => { await requireStudentLock(studentId, connection); await model.saveSettings(studentId, { ...input, dueDay }, actor, connection); return model.billingSettings(studentId, connection); });
};
const paymentDetails = (input) => {
  const amount = rupees(paise(input.amount, "Payment amount", { zero: false }));
  const paymentDate = validDate(input.paymentDate, "Payment date");
  if (paymentDate > todayInIndia()) fail("Actual payments cannot have a future date.");
  if (!["cash", "upi", "bank_transfer", "cheque", "other"].includes(input.mode)) fail("Select a valid payment mode.");
  return { amount, payment_date: paymentDate, mode: input.mode, reference: text(input.reference, 120), note: text(input.note) };
};
// Caller owns the student row lock. Apply a receipt oldest due first, or to one chosen bill.
const allocateReceipt = async (receipt, actor, connection, billId = null) => {
  const receipts = await model.receiptsForStudent(receipt.student_id, connection);
  const available = receipts.find((item) => item.id === receipt.id);
  if (!available || available.reversed_at) return;
  let remaining = paise(available.available_amount);
  const bills = (await model.studentBills(receipt.student_id, connection)).filter((bill) => bill.status === "issued" && (!billId || bill.id === billId));
  if (billId && !bills.length) fail("Select an issued bill belonging to this student.");
  for (const bill of bills) {
    const due = paise(bill.balance); const applied = remaining < due ? remaining : due;
    if (applied > 0n) { await model.addAllocation(receipt.id, bill.id, rupees(applied), actor, connection); remaining -= applied; }
    if (remaining === 0n) break;
  }
};
export const recordReceipt = async (input, actor) => {
  const studentId = validId(input.studentId), key = keyFor(input.idempotencyKey), payment = paymentDetails(input);
  const billId = input.billId ? validId(input.billId) : null;
  const autoAllocate = input.allocate !== false;
  const requestHash = hash({ studentId, ...payment, billId, autoAllocate });
  return transaction(async (connection) => {
    await requireStudentLock(studentId, connection);
    const existing = await repeated("receipt", key, requestHash, connection); if (existing) return existing;
    await model.restoreStudentLedger(studentId, connection);
    const id = newId();
    const receipt = { id, receipt_number: numberFor("RCPT", id), student_id: studentId, ...payment, recorded_by: actor, idempotency_key: key, request_hash: requestHash };
    await model.insertRecord("receipt", receipt, connection);
    if (autoAllocate) await allocateReceipt(receipt, actor, connection, billId);
    return model.recordById("receipt", id, connection);
  });
};
export const applyAdvance = async (studentId, actor) => transaction(async (connection) => {
  await requireStudentLock(studentId, connection);
  const receipts = await model.receiptsForStudent(studentId, connection);
  // Preserve receipt date order when applying previously unallocated credit.
  for (const receipt of receipts.filter((row) => !row.reversed_at && Number(row.available_amount) > 0).reverse()) await allocateReceipt(receipt, actor, connection);
  return { applied: true };
});
export const recordPayout = async (billId, input, actor) => {
  const key = keyFor(input.idempotencyKey), payment = paymentDetails(input), requestHash = hash({ billId, ...payment });
  return transaction(async (connection) => {
    let bill = await sourceBill(billId, connection); await requireStudentLock(bill.student_id, connection);
    const existing = await repeated("payout", key, requestHash, connection); if (existing) return existing;
    bill = await sourceBill(billId, connection); issuedBill(bill);
    if (paise(payment.amount) > paise(bill.payout_balance)) fail("Payout exceeds this bill's remaining tutor payable.", 409);
    const id = newId(); await model.insertRecord("payout", { id, payout_number: numberFor("PAY", id), bill_id: billId, ...payment, recorded_by: actor, idempotency_key: key, request_hash: requestHash }, connection);
    return model.recordById("payout", id, connection);
  });
};
export const reverseTransaction = async (kind, id, input, actor) => {
  if (!["receipt", "payout"].includes(kind)) fail("Invalid transaction type."); validId(id); const reason = reasonFor(input.reason);
  return transaction(async (connection) => {
    let record = await model.recordById(kind, id, connection); if (!record) fail("Transaction not found.", 404);
    const studentId = kind === "receipt" ? record.student_id : (await sourceBill(record.bill_id, connection)).student_id;
    await requireStudentLock(studentId, connection); record = await model.recordById(kind, id, connection);
    if (!record.reversed_at) await model.setRecordReversal(kind, id, reason, actor, connection);
    return model.recordById(kind, id, connection);
  });
};
export const adjustBill = async (id, input, actor) => {
  if (!["credit", "debit"].includes(input.kind)) fail("Select credit or debit.");
  const reason = reasonFor(input.reason), key = keyFor(input.idempotencyKey);
  const base = rupees(paise(input.baseAmount, "Adjustment before GST", { zero: false }));
  const requestHash = hash({ id, kind: input.kind, base, reason });
  return transaction(async (connection) => {
    let bill = await sourceBill(id, connection); await requireStudentLock(bill.student_id, connection);
    const existing = await repeated("adjustment", key, requestHash, connection); if (existing) return existing;
    bill = await sourceBill(id, connection); issuedBill(bill);
    const tax = taxBreakdown(base, bill.gst_rate, "exclusive"), delta = paise(tax.totalAmount);
    if (input.kind === "credit" && delta > paise(bill.balance)) fail("Credit cannot exceed the unpaid balance. Reverse an incorrect receipt first if needed.", 409);
    if (input.kind === "debit" && paise(bill.net_total) + delta > 999999999999n) fail("Adjusted total exceeds the allowed limit.");
    const adjustmentId = newId();
    await model.insertRecord("adjustment", { id: adjustmentId, bill_id: id, kind: input.kind, base_amount: base, gst_amount: tax.gstAmount, total_amount: tax.totalAmount, reason, recorded_by: actor, idempotency_key: key, request_hash: requestHash }, connection);
    return model.getBill(id, connection);
  });
};
export const studentLedger = async (id) => withTransaction(async (connection) => {
  const profile = await model.profileForLedger("student", validId(id), connection); if (!profile) fail("Student not found.", 404);
  const [bills, receipts, allocations, settings, assignments] = await Promise.all([model.studentBills(id, connection), model.receiptsForStudent(id, connection), model.allocationsForStudent(id, connection), model.billingSettings(id, connection), model.billingAssignments(id, connection)]);
  return { profile, bills, receipts, allocations, settings, assignments: assignments.map((row) => ({ id: row.id, teacherName: row.teacher_name, teacherCode: row.teacher_code, active: Boolean(row.active), status: row.status, fee: row.agreed_fee, tutorFee: row.tutor_fee, feeCycle: row.fee_cycle, gstRate: Number(row.gst_rate || 0), gstMode: row.gst_mode || "exclusive", tuitionStart: dateOnly(row.tuition_started_at), effectiveFrom: dateOnly(row.effective_from), endedAt: dateOnly(row.ended_at) })), totals: model.ledgerTotals(bills, receipts) };
});
export const teacherLedger = async (id) => withTransaction(async (connection) => {
  const profile = await model.profileForLedger("teacher", validId(id), connection); if (!profile) fail("Teacher not found.", 404);
  const [bills, payouts] = await Promise.all([model.teacherBills(id, connection), model.payoutsForTeacher(id, connection)]); return { profile, bills, payouts, totals: model.ledgerTotals(bills) };
});

// Corrections preserve the original entry and replace it in the same transaction.
export const editBill = async (id, input, actor) => {
  const reason = reasonFor(input.reason), key = keyFor(input.idempotencyKey);
  const baseFee = rupees(paise(input.baseFee, "Tuition before GST", { zero: false }));
  const tutorPayable = rupees(paise(input.tutorPayable, "Teacher payable"));
  const dueDate = validDate(input.dueDate, "Due date");
  const requestHash = hash({ id, baseFee, tutorPayable, dueDate, reason });
  return transaction(async (connection) => {
    let original = await sourceBill(id, connection); await requireStudentLock(original.student_id, connection);
    const existing = await repeated("bill", key, requestHash, connection);
    if (existing) return model.getBill(existing.id, connection);
    original = await sourceBill(id, connection);
    if (original.status === "void") fail("A deleted fee entry cannot be edited.", 409);
    const history = await model.billHistory(id, connection);
    if (paise(original.paid_amount) > 0n || paise(original.payout_paid) > 0n || history.adjustments.length) fail("This fee has payments, payouts or adjustments. Delete/reverse payments first; use credit/debit for an adjusted fee.", 409);
    if (dueDate < dateOnly(original.period_start)) fail("Due date cannot be before the teaching period.");
    const tax = taxBreakdown(baseFee, original.gst_rate, "exclusive"), replacementId = newId();
    await model.updateRecord("bill", id, { status: "void", voided_by: actor, voided_at: new Date(), void_reason: `Edited: ${reason}. Replacement ${numberFor("BILL", replacementId)}` }, connection);
    const fields = ["student_id", "teacher_id", "assignment_id", "student_name", "student_code", "teacher_name", "teacher_code", "period_start", "period_end", "quantity", "gst_rate"];
    const snapshot = Object.fromEntries(fields.map((field) => [field, original[field]]));
    await model.insertRecord("bill", { ...snapshot, id: replacementId, bill_number: numberFor("BILL", replacementId), due_date: dueDate, pricing_rule: "manual", agreed_fee: baseFee, gst_mode: "exclusive", base_fee: tax.baseFee, gst_amount: tax.gstAmount, total_amount: tax.totalAmount, tutor_payable: tutorPayable, status: original.status, ...(original.status === "issued" ? { issued_by: actor, issued_at: new Date() } : {}), note: `Correction of ${original.bill_number}: ${reason}`, created_by: actor, idempotency_key: key, request_hash: requestHash }, connection);
    return model.getBill(replacementId, connection);
  });
};

export const editTransaction = async (kind, id, input, actor) => {
  if (!["receipt", "payout"].includes(kind)) fail("Invalid transaction type."); validId(id);
  const reason = reasonFor(input.reason), key = keyFor(input.idempotencyKey), payment = paymentDetails(input);
  const requestHash = hash({ kind, id, ...payment, reason });
  return transaction(async (connection) => {
    let original = await model.recordById(kind, id, connection); if (!original) fail("Transaction not found.", 404);
    const studentId = kind === "receipt" ? original.student_id : (await sourceBill(original.bill_id, connection)).student_id;
    await requireStudentLock(studentId, connection);
    const existing = await repeated(kind, key, requestHash, connection); if (existing) return existing;
    original = await model.recordById(kind, id, connection);
    if (original.reversed_at) fail("A deleted or replaced payment cannot be edited.", 409);
    const replacementId = newId();
    await model.setRecordReversal(kind, id, `Edited: ${reason}. Replacement ${numberFor(kind === "receipt" ? "RCPT" : "PAY", replacementId)}`, actor, connection);
    const replacement = { id: replacementId, ...payment, note: text(`Correction of ${original.receipt_number || original.payout_number}: ${reason}${payment.note ? ` · ${payment.note}` : ""}`), recorded_by: actor, idempotency_key: key, request_hash: requestHash };
    if (kind === "receipt") {
      Object.assign(replacement, { student_id: studentId, receipt_number: numberFor("RCPT", replacementId) });
      await model.insertRecord(kind, replacement, connection);
      await allocateReceipt(replacement, actor, connection);
    } else {
      const bill = await sourceBill(original.bill_id, connection); issuedBill(bill);
      if (paise(payment.amount) > paise(bill.payout_balance)) fail("Payment exceeds the remaining teacher payable.", 409);
      Object.assign(replacement, { bill_id: bill.id, payout_number: numberFor("PAY", replacementId) });
      await model.insertRecord(kind, replacement, connection);
    }
    return model.recordById(kind, replacementId, connection);
  });
};

export const deleteStudentLedger = async (id, input, actor) => {
  validId(id); const reason = reasonFor(input.reason);
  if (input.confirm !== true) fail("Confirm deletion of this student's financial records.");
  return transaction(async (connection) => {
    await requireStudentLock(id, connection);
    const [bills, receipts] = await Promise.all([model.studentBills(id, connection), model.receiptsForStudent(id, connection)]);
    const auditReason = `Student financial records deleted: ${reason}`;
    for (const receipt of receipts) if (!receipt.reversed_at) await model.setRecordReversal("receipt", receipt.id, auditReason, actor, connection);
    for (const bill of bills) {
      const history = await model.billHistory(bill.id, connection);
      for (const payout of history.payouts) if (!payout.reversed_at) await model.setRecordReversal("payout", payout.id, auditReason, actor, connection);
      if (bill.status !== "void") await model.updateRecord("bill", bill.id, { status: "void", voided_by: actor, voided_at: new Date(), void_reason: auditReason }, connection);
    }
    await model.archiveStudentLedger(id, reason, actor, connection);
    return { deleted: true };
  });
};

export const deleteTeacherLedger = async (id, input, actor) => {
  validId(id); const reason = reasonFor(input.reason);
  if (input.confirm !== true) fail("Confirm deletion of this teacher's financial records.");
  return transaction(async (connection) => {
    if (!(await model.profileForLedger("teacher", id, connection))) fail("Teacher not found.", 404);
    const initial = await model.teacherBills(id, connection);
    const students = [...new Set(initial.map((bill) => bill.student_id))].sort();
    for (const studentId of students) await requireStudentLock(studentId, connection);
    const bills = await model.teacherBills(id, connection);
    if (bills.some((bill) => !students.includes(bill.student_id))) fail("New fee entries were added. Review and retry deletion.", 409);
    if (bills.some((bill) => paise(bill.paid_amount) > 0n)) fail("A linked student fee has received payments. Delete/reverse those payments in Payment history first, then delete this teacher's records.", 409);
    const auditReason = `Teacher financial records deleted: ${reason}`;
    for (const bill of bills) {
      const history = await model.billHistory(bill.id, connection);
      for (const payout of history.payouts) if (!payout.reversed_at) await model.setRecordReversal("payout", payout.id, auditReason, actor, connection);
      if (bill.status !== "void") await model.updateRecord("bill", bill.id, { status: "void", voided_by: actor, voided_at: new Date(), void_reason: auditReason }, connection);
    }
    await model.archiveTeacherLedger(id, reason, actor, connection);
    return { deleted: true };
  });
};
