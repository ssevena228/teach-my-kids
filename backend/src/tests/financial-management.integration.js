import "dotenv/config";
import { env } from "../config/env.js";
import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { connectDB, disconnectDB, query } from "../config/db.js";
import { newId } from "../utils/database.js";
import { createTeacherRegistrationRecord, createStudentRegistrationRecord } from "../models/registration.model.js";
import { createAssignmentRecord, updateAssignmentRecord } from "../models/assignment.model.js";
import * as finance from "../services/financial-management.service.js";
import * as model from "../models/finance.model.js";
import { todayInIndia } from "../services/finance-calculation.service.js";

assert.ok(env.nodeEnv === "test" && /test/i.test(env.dbName || ""), "Integration tests require an isolated test database.");

const students = [], teachers = [];
const actor = "finance-integration-test", key = () => newId();
before(async () => { assert.ok(await connectDB()); await query("SELECT id FROM finance_bills LIMIT 0"); });
after(async () => {
  try {
    for (const id of students) {
      await query("DELETE a FROM finance_allocations a JOIN finance_receipts r ON r.id=a.receipt_id WHERE r.student_id=?", [id]);
      await query("DELETE a FROM finance_adjustments a JOIN finance_bills b ON b.id=a.bill_id WHERE b.student_id=?", [id]);
      await query("DELETE p FROM finance_payouts p JOIN finance_bills b ON b.id=p.bill_id WHERE b.student_id=?", [id]);
      await query("DELETE FROM finance_bills WHERE student_id=?", [id]); await query("DELETE FROM finance_receipts WHERE student_id=?", [id]);
      await query("DELETE FROM finance_billing_settings WHERE student_id=?", [id]); await query("DELETE FROM assignments WHERE student_enquiry_id=?", [id]); await query("DELETE FROM student_registrations WHERE id=?", [id]);
    }
    for (const id of teachers) await query("DELETE FROM teacher_registrations WHERE id=?", [id]);
  } finally { await disconnectDB(); }
});
const fixture = async () => {
  const teacher = await createTeacherRegistrationRecord({ fullName: "Finance Test Tutor", mobileNumber: "9876543210", email: `${newId()}@example.invalid`, gender: "Male", highestQualification: "B.Ed", teachingExperience: 3, currentAddress: "Test street", addressLocality: "Test area", addressCity: "Kanpur", addressState: "Uttar Pradesh", addressPincode: "208001", subjects: ["Maths"], classesHandled: ["Class 2"], preferredLocations: ["Test area"], teachingModes: ["Offline / At Student's Home"], verificationStatus: "verified", contactConsent: false, feeNegotiable: false });
  teachers.push(teacher.id);
  const student = await createStudentRegistrationRecord({ fullName: "Finance Test Student", guardianName: "Test Parent", contactNumber: "9876543210", email: `${newId()}@example.invalid`, schoolName: "Test School", educationBoard: "CBSE", classGrade: "Class 2", subjectSelection: "all", subjects: [], tuitionMode: "Home Tuition", addressLine: "Test street", locality: "Test area", city: "Kanpur", state: "Uttar Pradesh", pincode: "208001", preferredBatchTime: "16:00", contactConsent: false });
  students.push(student.id);
  const assignment = await createAssignmentRecord({ studentEnquiryId: student.id, tutorId: teacher.id, tuitionMode: "Home Tuition", status: "tuition_started", tuitionStartedAt: "2026-10-14", agreedFee: 3100, tutorFee: 2480, feeCycle: "monthly", gstRate: 18, gstMode: "exclusive", assignedBy: actor });
  return { teacher, student, assignment };
};
const draft = async (item, overrides = {}) => {
  const input = { assignmentId: item.assignment.id, month: "2026-10", ...overrides };
  const preview = await finance.previewBill(input);
  const request = { ...input, previewToken: preview.previewToken, idempotencyKey: key() };
  return { bill: await finance.createBill(request, actor), request, preview };
};
const issue = async (item, overrides) => { const data = await draft(item, overrides); return finance.changeBillStatus(data.bill.id, "issue", {}, actor); };
const receive = (studentId, amount, extra = {}) => finance.recordReceipt({ studentId, amount, paymentDate: todayInIndia(), mode: "upi", reference: "TEST-UPI", idempotencyKey: key(), ...extra }, actor);
const payout = (billId, amount, extra = {}) => finance.recordPayout(billId, { amount, paymentDate: todayInIndia(), mode: "bank_transfer", idempotencyKey: key(), ...extra }, actor);

test("draft is immutable, idempotent and excluded from balances until issued; overlapping periods are blocked", async () => {
  const item = await fixture(); const data = await draft(item);
  assert.equal(data.bill.total_amount, 2124); assert.equal(data.bill.tutor_payable, 1440); assert.equal(data.bill.status, "draft");
  assert.equal((await finance.studentLedger(item.student.id)).totals.outstanding, 0);
  assert.equal((await finance.createBill(data.request, actor)).id, data.bill.id);
  await assert.rejects(draft(item), { status: 409 });
  const issued = await finance.changeBillStatus(data.bill.id, "issue", {}, actor);
  assert.equal(issued.balance, 2124);
  await updateAssignmentRecord(item.assignment.id, { agreedFee: 5000, tutorFee: 3000 });
  assert.equal((await model.getBill(issued.id)).total_amount, 2124);
});

test("partial payments, overpayment advance and cross-bill allocation reconcile exactly", async () => {
  const item = await fixture(); const first = await issue(item);
  const receipt = await receive(item.student.id, 1000);
  assert.equal((await model.getBill(first.id)).balance, 1124);
  await receive(item.student.id, 1200);
  const ledger = await finance.studentLedger(item.student.id);
  assert.equal(ledger.totals.received, 2200);
  assert.deepEqual([ledger.totals.paid, ledger.totals.outstanding, ledger.totals.advance], [2124, 0, 76]);
  const second = await issue(item, { month: "2026-11" });
  await finance.applyAdvance(item.student.id, actor);
  assert.equal((await model.getBill(second.id)).paid_amount, 76);
  assert.equal((await finance.studentLedger(item.student.id)).totals.advance, 0);
  await finance.reverseTransaction("receipt", receipt.id, { reason: "Wrong receipt entry" }, actor);
  assert.equal((await model.getBill(first.id)).balance, 1000);
});

test("one payment may cover several issued bills; duplicate submission cannot double collection", async () => {
  const item = await fixture(); const first = await issue(item), second = await issue(item, { month: "2026-11" });
  const idempotencyKey = key();
  const [one, two] = await Promise.all([receive(item.student.id, 4000, { idempotencyKey }), receive(item.student.id, 4000, { idempotencyKey })]);
  assert.equal(one.id, two.id);
  assert.equal((await model.getBill(first.id)).paid_amount, 2124); assert.equal((await model.getBill(second.id)).paid_amount, 1876);
  await assert.rejects(receive(item.student.id, 4500, { idempotencyKey }), { status: 409 });
});

test("payouts are independent of collections and cannot exceed payable; reversal preserves history", async () => {
  const item = await fixture(), bill = await issue(item);
  const record = await payout(bill.id, 500);
  assert.equal((await finance.teacherLedger(item.teacher.id)).totals.payoutPending, 940);
  assert.equal((await model.getBill(bill.id)).paid_amount, 0);
  await assert.rejects(payout(bill.id, 1000), { status: 409 });
  await assert.rejects(finance.changeBillStatus(bill.id, "void", { reason: "Cancel billing" }, actor), { status: 409 });
  await finance.reverseTransaction("payout", record.id, { reason: "Incorrect payout record" }, actor);
  await finance.changeBillStatus(bill.id, "void", { reason: "Replace incorrect bill" }, actor);
  assert.equal((await finance.teacherLedger(item.teacher.id)).totals.payoutPending, 0);
  assert.ok((await model.billHistory(bill.id)).payouts[0].reversed_at);
});

test("credit/debit adjustments use saved GST and do not change tutor payable", async () => {
  const item = await fixture(), bill = await issue(item);
  const body = { kind: "credit", baseAmount: 100, reason: "Agreed class discount", idempotencyKey: key() };
  await finance.adjustBill(bill.id, body, actor); await finance.adjustBill(bill.id, body, actor);
  let current = await model.getBill(bill.id); assert.equal(current.net_total, 2006); assert.equal(current.tutor_payable, 1440);
  await finance.adjustBill(bill.id, { kind: "debit", baseAmount: 50, reason: "Additional agreed class", idempotencyKey: key() }, actor);
  current = await model.getBill(bill.id); assert.equal(current.net_total, 2065);
  await receive(item.student.id, 2000);
  await assert.rejects(finance.adjustBill(bill.id, { kind: "credit", baseAmount: 100, reason: "Too much credit", idempotencyKey: key() }, actor), { status: 409 });
});

test("concurrent collections and payouts cannot over-allocate or overpay", async () => {
  const item = await fixture(), bill = await issue(item);
  await Promise.all([receive(item.student.id, 2000), receive(item.student.id, 2000)]);
  const ledger = await finance.studentLedger(item.student.id);
  assert.equal(ledger.totals.paid, 2124); assert.equal(ledger.totals.advance, 1876);
  const results = await Promise.allSettled([payout(bill.id, 1000), payout(bill.id, 1000)]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal((await model.getBill(bill.id)).payout_paid, 1000);
});

test("invalid cross-student allocations roll back the entire payment entry", async () => {
  const one = await fixture(), other = await fixture(); const bill = await issue(other);
  await assert.rejects(receive(one.student.id, 500, { billId: bill.id }), { status: 400 });
  assert.equal((await finance.studentLedger(one.student.id)).receipts.length, 0);
});

test("billing settings support anniversary/manual fees; stale previews cannot save", async () => {
  const item = await fixture(); const old = await finance.previewBill({ assignmentId: item.assignment.id, month: "2026-10" });
  await finance.updateBillingSettings(item.student.id, { cycle: "anniversary", dueDay: 25, partialRule: "manual" }, actor);
  await assert.rejects(finance.createBill({ assignmentId: item.assignment.id, month: "2026-10", previewToken: old.previewToken, idempotencyKey: key() }, actor), { status: 409 });
  const next = await draft(item);
  assert.equal(next.bill.period_end, "2026-11-13"); assert.equal(next.bill.total_amount, 3658);
});

test("financial lists, overview and transaction audit queries return consistent records", async () => {
  const item = await fixture(), bill = await issue(item); const receipt = await receive(item.student.id, 1000);
  const options = { month: "2026-10", page: 1, limit: 25, search: bill.bill_number };
  assert.equal((await model.listBills(options)).items[0].id, bill.id);
  assert.equal((await model.listBills({ ...options, status: "draft" })).pagination.total, 0);
  const overview = await model.overview("2026-10"); assert.ok(Number(overview.billed) >= bill.total_amount);
  const rows = await model.listTransactions({ ...options, month: todayInIndia().slice(0, 7), search: receipt.receipt_number });
  assert.equal(rows.items[0].id, receipt.id);
  const people = await model.listParties("student", { ...options, search: (await finance.studentLedger(item.student.id)).profile.public_id });
  assert.equal(people.items[0].outstanding, 1124);
  assert.equal((await model.billHistory(bill.id)).payments[0].allocated_amount, 1000);
});

test("teacher changes cannot double-bill an already billed teaching period", async () => {
  const item = await fixture(), other = await fixture(), original = await issue(item);
  await updateAssignmentRecord(item.assignment.id, { active: false, status: "reassigned", endedAt: "2026-10-20" });
  const nextAssignment = await createAssignmentRecord({ studentEnquiryId: item.student.id, tutorId: other.teacher.id, tuitionMode: "Home Tuition", status: "tuition_started", tuitionStartedAt: "2026-10-14", effectiveFrom: "2026-10-20", previousAssignmentId: item.assignment.id, agreedFee: 3100, tutorFee: 2480, feeCycle: "monthly", gstRate: 18, gstMode: "exclusive", assignedBy: actor });
  const next = { ...item, assignment: nextAssignment };
  await assert.rejects(draft(next), { status: 409 });
  await finance.changeBillStatus(original.id, "void", { reason: "Split bill after teacher change" }, actor);
  const first = await issue(item), second = await issue(next);
  assert.equal(first.period_end, "2026-10-19"); assert.equal(second.period_start, "2026-10-20");
  assert.equal(first.total_amount + second.total_amount, 2124);
});

test("simple fee confirmation immediately creates dues and allows teacher payment exactly once", async () => {
  const item = await fixture();
  const { bill, request } = await draft(item, { issueNow: true });
  assert.equal(bill.status, "issued");
  assert.equal(bill.issued_by, actor);
  assert.equal((await finance.studentLedger(item.student.id)).totals.outstanding, 2124);
  assert.equal((await finance.teacherLedger(item.teacher.id)).totals.tutorPayable, 1440);
  assert.equal((await finance.createBill(request, actor)).id, bill.id);
  await assert.rejects(finance.createBill({ ...request, issueNow: false }, actor), { status: 409 });
  await payout(bill.id, 500);
  const totals = (await finance.teacherLedger(item.teacher.id)).totals;
  assert.equal(totals.payoutPaid, 500);
  assert.equal(totals.payoutPending, 940);
});


test("finance fee history and ledgers filter by full and partial student and teacher IDs", async () => {
  const item = await fixture(), bill = await issue(item);
  const options = { month: "2026-10", page: 1, limit: 25 };
  for (const [role, id, code] of [["student", item.student.id, bill.student_code], ["teacher", item.teacher.id, bill.teacher_code]]) {
    assert.ok(code);
    for (const search of [code, code.slice(-6).toLowerCase()]) {
      assert.ok((await model.listBills({ ...options, search })).items.some((row) => row.id === bill.id));
      assert.ok((await model.listParties(role, { ...options, search })).items.some((row) => row.id === id));
    }
  }
});

test("fee edit replaces atomically, preserves original and blocks editing settled fees", async () => {
  const item = await fixture(), bill = await issue(item);
  const body = { baseFee: "2000", tutorPayable: "1600", dueDate: "2026-10-28", reason: "Correct agreed fee", idempotencyKey: key() };
  const edited = await finance.editBill(bill.id, body, actor);
  assert.equal(edited.total_amount, 2360); assert.equal(edited.tutor_payable, 1600);
  assert.equal((await model.getBill(bill.id)).status, "void");
  assert.equal((await finance.editBill(bill.id, body, actor)).id, edited.id);
  assert.equal((await finance.studentLedger(item.student.id)).totals.outstanding, 2360);
  await receive(item.student.id, 500);
  await assert.rejects(finance.editBill(edited.id, { ...body, idempotencyKey: key() }, actor), { status: 409 });
  assert.equal((await model.getBill(edited.id)).status, "issued");
});

test("payment edits preserve originals, recalculate balances and reject overpay with full rollback", async () => {
  const item = await fixture(), bill = await issue(item), receipt = await receive(item.student.id, 500);
  const body = { amount: 700, paymentDate: todayInIndia(), mode: "cash", reason: "Correct received amount", idempotencyKey: key() };
  const edited = await finance.editTransaction("receipt", receipt.id, body, actor);
  assert.equal((await finance.editTransaction("receipt", receipt.id, body, actor)).id, edited.id);
  assert.ok((await model.recordById("receipt", receipt.id)).reversed_at);
  assert.equal((await model.getBill(bill.id)).paid_amount, 700);
  const paid = await payout(bill.id, 500);
  await assert.rejects(finance.editTransaction("payout", paid.id, { ...body, amount: 1500, idempotencyKey: key() }, actor), { status: 409 });
  assert.equal((await model.recordById("payout", paid.id)).reversed_at, null);
  await finance.editTransaction("payout", paid.id, { ...body, amount: 600, idempotencyKey: key() }, actor);
  assert.equal((await model.getBill(bill.id)).payout_paid, 600);
  await finance.reverseTransaction("receipt", edited.id, { reason: "Delete incorrect payment" }, actor);
  assert.equal((await model.getBill(bill.id)).paid_amount, 0);
});

test("finance shows agreed tuition terms before billing and prepares dues from those saved rates", async () => {
  const item = await fixture();
  const options = { page: 1, limit: 25, search: item.student.email };
  const studentLedger = await finance.studentLedger(item.student.id);
  const code = studentLedger.profile.public_id;
  const studentRow = (await model.listParties("student", { ...options, search: code })).items.find((row) => row.id === item.student.id);
  assert.equal(studentRow.billed, 0);
  assert.equal(studentRow.agreed_terms.length, 1);
  assert.equal(studentRow.agreed_terms[0].agreed_fee, 3100);
  assert.equal(studentRow.agreed_terms[0].tutor_fee, 2480);
  assert.equal(studentRow.agreed_terms[0].tuition_started_at, "2026-10-14");
  assert.equal(studentLedger.assignments[0].gstRate, 18);
  const teacherCode = (await finance.teacherLedger(item.teacher.id)).profile.public_id;
  const teacherRow = (await model.listParties("teacher", { ...options, search: teacherCode })).items.find((row) => row.id === item.teacher.id);
  assert.equal(teacherRow.agreed_terms[0].student_id, item.student.id);
  const bill = await issue(item, { month: "2026-11" });
  assert.equal(bill.agreed_fee, 3100); assert.equal(bill.tutor_payable, 2480); assert.equal(bill.total_amount, 3658);
  await updateAssignmentRecord(item.assignment.id, { agreedFee: 4000, tutorFee: 3000 });
  assert.equal((await model.getBill(bill.id)).total_amount, 3658);
});

test("simple student summary separates GST, commission, student dues and teacher dues", async () => {
  const item = await fixture();
  const bill = await issue(item, { month: "2026-11" });
  await receive(item.student.id, 2000);
  await payout(bill.id, 1000);
  const code = (await finance.studentLedger(item.student.id)).profile.public_id;
  const row = (await model.listParties("student", { search: code, page: 1, limit: 25 })).items.find((entry) => entry.id === item.student.id);
  assert.equal(row.tuition_base, 3100); assert.equal(row.gst_total, 558); assert.equal(row.billed, 3658);
  assert.equal(row.received, 2000); assert.equal(row.outstanding, 1658);
  assert.equal(row.payable, 2480); assert.equal(row.payout_paid, 1000); assert.equal(row.payout_pending, 1480);
  assert.equal(row.commission, 620);
});

test("billing screen uses saved rates for full month and explicit GST treatment only affects the new bill", async () => {
  const item = await fixture();
  await finance.updateBillingSettings(item.student.id, { cycle: "calendar", dueDay: 25, partialRule: "manual" }, actor);
  const regular = await finance.previewBill({ assignmentId: item.assignment.id, month: "2026-11", pricingRule: "prorata" });
  assert.equal(regular.periodStart, "2026-11-01"); assert.equal(regular.periodEnd, "2026-11-30");
  assert.equal(regular.dueDate, "2026-11-25"); assert.equal(regular.agreedFee, 3100); assert.equal(regular.tutorPayable, 2480);
  const inclusive = await draft(item, { month: "2026-11", pricingRule: "prorata", gstMode: "inclusive", issueNow: true });
  assert.equal(inclusive.bill.total_amount, 3100); assert.equal(inclusive.bill.gst_mode, "inclusive");
  assert.equal((await model.assignmentForBilling(item.assignment.id)).gst_mode, "exclusive");
  await assert.rejects(finance.createBill({ ...inclusive.request, gstMode: "exclusive" }, actor), { status: 409 });
  await assert.rejects(finance.previewBill({ assignmentId: item.assignment.id, month: "2026-12", gstMode: "invalid" }), { status: 400 });
});

test("student row deletion cancels all periods and payments and hides row while preserving audit", async () => {
  const item = await fixture(), bill = await issue(item);
  await receive(item.student.id, 1000); await payout(bill.id, 500);
  const second = await issue(item, { month: "2026-11" });
  const code = (await finance.studentLedger(item.student.id)).profile.public_id;
  const options = { search: code, page: 1, limit: 25 };
  await assert.rejects(finance.deleteStudentLedger(item.student.id, { reason: "Wrong student records" }, actor), { status: 400 });
  await finance.deleteStudentLedger(item.student.id, { reason: "Wrong student records", confirm: true }, actor);
  await finance.deleteStudentLedger(item.student.id, { reason: "Duplicate retry", confirm: true }, actor);
  assert.equal((await model.listParties("student", options)).pagination.total, 0);
  assert.equal((await model.listParties("student", { ...options, includeArchived: true })).pagination.total, 1);
  const ledger = await finance.studentLedger(item.student.id);
  assert.equal(ledger.totals.outstanding, 0); assert.equal(ledger.totals.received, 0); assert.equal(ledger.totals.payoutPending, 0); assert.equal(ledger.totals.payoutPaid, 0);
  assert.equal((await model.getBill(second.id)).status, "void");
  assert.ok((await model.billHistory(bill.id)).payouts[0].reversed_at);
  assert.ok(ledger.receipts[0].reversed_at);
  assert.ok(ledger.profile.name);
  await issue(item, { month: "2026-12" });
  assert.equal((await model.listParties("student", options)).pagination.total, 1);
});

test("teacher row deletion cancels linked fees and payouts, hides row and preserves history", async () => {
  const item = await fixture(), bill = await issue(item);
  const paid = await payout(bill.id, 500);
  const code = (await finance.teacherLedger(item.teacher.id)).profile.public_id;
  await finance.deleteTeacherLedger(item.teacher.id, { reason: "Incorrect teacher records", confirm: true }, actor);
  const options = { search: code, page: 1, limit: 25 };
  assert.equal((await model.listParties("teacher", options)).pagination.total, 0);
  assert.equal((await model.listParties("teacher", { ...options, includeArchived: true })).pagination.total, 1);
  assert.equal((await model.getBill(bill.id)).status, "void");
  assert.ok((await model.recordById("payout", paid.id)).reversed_at);
  assert.equal((await finance.studentLedger(item.student.id)).totals.outstanding, 0);
  await issue(item, { month: "2026-12" });
  assert.equal((await model.listParties("teacher", options)).pagination.total, 1);
});

test("teacher deletion with linked collection is blocked without changing fees or payouts", async () => {
  const item = await fixture(), bill = await issue(item);
  const receipt = await receive(item.student.id, 500); const paid = await payout(bill.id, 300);
  await assert.rejects(finance.deleteTeacherLedger(item.teacher.id, { reason: "Delete test teacher", confirm: true }, actor), { status: 409 });
  assert.equal((await model.getBill(bill.id)).status, "issued");
  assert.equal((await model.recordById("payout", paid.id)).reversed_at, null);
  await finance.reverseTransaction("receipt", receipt.id, { reason: "Remove incorrect receipt" }, actor);
  await finance.deleteTeacherLedger(item.teacher.id, { reason: "Delete test teacher", confirm: true }, actor);
  assert.equal((await model.getBill(bill.id)).status, "void");
});

test("permanent student deletion requires confirmation and archive, then removes every linked finance row", async () => {
  const { permanentlyDeleteProfile } = await import("../services/profile-deletion.service.js");
  const { deleteStudentProfile } = await import("../controllers/admin-management.controller.js");
  const item = await fixture(); const unrelated = await fixture();
  const bill = await issue(item); const receipt = await receive(item.student.id, 1000);
  const payment = await payout(bill.id, 200);
  await finance.updateBillingSettings(item.student.id, { cycle: "calendar", dueDay: 25, partialRule: "prorata" }, actor);
  await assert.rejects(permanentlyDeleteProfile("student", item.student.id, ""), { status: 400 });
  await assert.rejects(permanentlyDeleteProfile("student", item.student.id, "DELETE"), { status: 409 });
  await deleteStudentProfile({ params: { id: item.student.id }, user: { username: actor } }, { json: (body) => assert.equal(body.success, true) }, (error) => { throw error; });
  await permanentlyDeleteProfile("student", item.student.id, "DELETE");
  for (const [table, column, id] of [
    ["student_registrations", "id", item.student.id], ["assignments", "student_enquiry_id", item.student.id],
    ["portal_accounts", "student_id", item.student.id], ["finance_bills", "id", bill.id],
    ["finance_receipts", "id", receipt.id], ["finance_payouts", "id", payment.id],
    ["finance_billing_settings", "student_id", item.student.id], ["finance_allocations", "bill_id", bill.id],
    ["student_status_history", "student_id", item.student.id],
  ]) assert.equal((await query(`SELECT COUNT(*) total FROM ${table} WHERE ${column}=?`, [id]))[0].total, 0, table);
  assert.equal((await query("SELECT COUNT(*) total FROM teacher_registrations WHERE id=?", [item.teacher.id]))[0].total, 1);
  assert.equal((await query("SELECT COUNT(*) total FROM student_registrations WHERE id=?", [unrelated.student.id]))[0].total, 1);
});

test("permanent teacher deletion preserves other teachers' bills and shared student receipts", async () => {
  const { permanentlyDeleteProfile } = await import("../services/profile-deletion.service.js");
  const { deleteTutorProfile } = await import("../controllers/admin-management.controller.js");
  const item = await fixture(); const other = await fixture();
  const firstBill = await issue(item); const receipt = await receive(item.student.id, 3000);
  await updateAssignmentRecord(item.assignment.id, { active: false, status: "reassigned" });
  const next = await createAssignmentRecord({ studentEnquiryId: item.student.id, tutorId: other.teacher.id, tuitionMode: "Home Tuition", status: "tuition_started", tuitionStartedAt: "2026-11-01", agreedFee: 3100, tutorFee: 2480, feeCycle: "monthly", assignedBy: actor, previousAssignmentId: item.assignment.id });
  const secondBill = await issue({ ...item, assignment: next }, { month: "2026-11" });
  await finance.applyAdvance(item.student.id, actor);
  const allocationsBefore = await query("SELECT * FROM finance_allocations WHERE bill_id=?", [secondBill.id]);
  assert.ok(allocationsBefore.length);
  await deleteTutorProfile({ params: { id: item.teacher.id }, user: { username: actor } }, { json: (body) => assert.equal(body.success, true) }, (error) => { throw error; });
  await permanentlyDeleteProfile("teacher", item.teacher.id, "DELETE");
  assert.equal((await query("SELECT COUNT(*) total FROM teacher_registrations WHERE id=?", [item.teacher.id]))[0].total, 0);
  assert.equal((await query("SELECT COUNT(*) total FROM finance_bills WHERE id=?", [firstBill.id]))[0].total, 0);
  assert.equal((await query("SELECT COUNT(*) total FROM assignments WHERE id=?", [item.assignment.id]))[0].total, 0);
  assert.equal((await query("SELECT COUNT(*) total FROM finance_receipts WHERE id=?", [receipt.id]))[0].total, 1);
  assert.equal((await query("SELECT COUNT(*) total FROM finance_bills WHERE id=?", [secondBill.id]))[0].total, 1);
  assert.deepEqual(await query("SELECT * FROM finance_allocations WHERE bill_id=?", [secondBill.id]), allocationsBefore);
  assert.equal((await query("SELECT previous_assignment_id FROM assignments WHERE id=?", [next.id]))[0].previous_assignment_id, null);
});

test("portal dashboards show each user's own fees and hide the other role's financial fields", async () => {
  const { getPortalDashboard } = await import("../controllers/portal.controller.js");
  const item = await fixture(), other = await fixture();
  const bill = await issue(item);
  await issue(other);
  const receipt = await receive(item.student.id, 1000);
  await payout(bill.id, 200);
  await finance.adjustBill(bill.id, { kind: "credit", baseAmount: 100, reason: "Agreed discount", idempotencyKey: key() }, actor);
  const unconfirmed = await draft(item, { month: "2026-11" });
  const cancelled = await draft(item, { month: "2026-12" });
  await finance.changeBillStatus(cancelled.bill.id, "void", { reason: "Period cancelled" }, actor);
  const dashboard = async (role) => {
    let body;
    // Query/body IDs must never override authenticated profile ownership.
    await getPortalDashboard({ portalUser: { role, studentId: item.student.id, teacherId: item.teacher.id }, query: { studentId: other.student.id, teacherId: other.teacher.id }, body: { studentId: other.student.id } }, { json: (result) => { body = result; } }, (error) => { throw error; });
    return body;
  };
  const student = await dashboard("student"), teacher = await dashboard("teacher");
  assert.deepEqual(student.finance.totals, { billed: 2006, paid: 1000, pending: 1006, advance: 0 });
  assert.deepEqual(teacher.finance.totals, { payable: 1440, paid: 200, pending: 1240 });
  for (const result of [student, teacher]) {
    assert.equal(result.finance.bills.length, 1);
    assert.equal(result.finance.bills[0].id, bill.id);
    assert.ok(!JSON.stringify(result.finance).includes(unconfirmed.bill.id));
    assert.ok(!JSON.stringify(result.finance).includes(cancelled.bill.id));
  }
  const studentBill = student.finance.bills[0], teacherBill = teacher.finance.bills[0];
  assert.equal(studentBill.baseFee, 1700); assert.equal(studentBill.gstAmount, 306);
  for (const field of ["tutor_payable", "tutorPayable", "payout_paid", "payout_balance", "platformMargin", "studentName", "note", "created_by"]) assert.equal(Object.hasOwn(studentBill, field), false, field);
  for (const field of ["baseFee", "gstAmount", "gstRate", "net_total", "balance", "teacherName", "platformMargin", "note", "created_by"]) assert.equal(Object.hasOwn(teacherBill, field), false, field);
  assert.equal(teacherBill.total, 1440); assert.equal(teacherBill.status, "partially_paid");
  await finance.reverseTransaction("receipt", receipt.id, { reason: "Wrong payment" }, actor);
  assert.deepEqual((await dashboard("student")).finance.totals, { billed: 2006, paid: 0, pending: 2006, advance: 0 });
});

test("portal fee summary is empty before confirmation and tracks advance credit separately", async () => {
  const { getPortalFinance } = await import("../services/portal-finance.service.js");
  const item = await fixture();
  await draft(item);
  await receive(item.student.id, 500);
  assert.deepEqual(await getPortalFinance("student", item.student.id), { totals: { billed: 0, paid: 0, pending: 0, advance: 500 }, bills: [] });
  assert.deepEqual(await getPortalFinance("teacher", item.teacher.id), { totals: { payable: 0, paid: 0, pending: 0 }, bills: [] });
});
