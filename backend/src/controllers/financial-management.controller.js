import * as model from "../models/finance.model.js";
import * as service from "../services/financial-management.service.js";
import { fail, todayInIndia, validMonth } from "../services/finance-calculation.service.js";

const action = (work, message, status = 200) => async (req, res, next) => {
  try { return res.status(status).json({ success: true, message, ...(await work(req)) }); }
  catch (error) { return next(error); }
};
const options = (req) => {
  const page = Number(req.query.page || 1), limit = Number(req.query.limit || 25);
  if (!Number.isInteger(page) || page < 1 || page > 100000 || !Number.isInteger(limit) || limit < 1 || limit > 100) fail("Invalid pagination.");
  if (req.query.month) validMonth(req.query.month);
  return { page, limit, includeArchived: req.query.includeArchived === "true", search: String(req.query.search || "").trim().slice(0, 100), month: req.query.month || null };
};
export const getOverview = action(async (req) => ({ overview: await model.overview(validMonth(req.query.month || todayInIndia().slice(0, 7))) }));
export const getBills = action(async (req) => {
  const status = req.query.status || null;
  if (status && !["draft", "issued", "void", "paid", "unpaid", "partially_paid", "overdue"].includes(status)) fail("Invalid bill status.");
  return model.listBills({ ...options(req), status });
});
export const getParties = action(async (req) => {
  if (!["student", "teacher"].includes(req.params.role)) fail("Invalid ledger type.");
  return model.listParties(req.params.role, options(req));
});
export const getTransactions = action(async (req) => model.listTransactions(options(req)));
export const getStudentLedger = action(async (req) => ({ ledger: await service.studentLedger(req.params.id) }));
export const getTeacherLedger = action(async (req) => ({ ledger: await service.teacherLedger(req.params.id) }));
export const getBillDetails = action(async (req) => {
  const bill = await model.getBill(service.validId(req.params.id)); if (!bill) fail("Bill not found.", 404);
  return { bill, history: await model.billHistory(bill.id) };
});
export const saveBillingSettings = action(async (req) => ({ settings: await service.updateBillingSettings(req.params.id, req.body, req.user.username) }), "Billing settings saved.");
export const previewBill = action(async (req) => ({ preview: await service.previewBill(req.body) }));
export const createBill = action(async (req) => ({ bill: await service.createBill(req.body, req.user.username) }), "Fee entry saved.", 201);
export const issueBill = action(async (req) => ({ bill: await service.changeBillStatus(req.params.id, "issue", req.body, req.user.username) }), "Bill issued.");
export const voidBill = action(async (req) => ({ bill: await service.changeBillStatus(req.params.id, "void", req.body, req.user.username) }), "Bill voided; history preserved.");
export const recordReceipt = action(async (req) => ({ receipt: await service.recordReceipt(req.body, req.user.username) }), "Payment recorded.", 201);
export const recordPayout = action(async (req) => ({ payout: await service.recordPayout(req.params.id, req.body, req.user.username) }), "Payout recorded.", 201);
export const applyAdvance = action(async (req) => service.applyAdvance(req.params.id, req.user.username), "Available advance applied to outstanding bills.");
export const reverseTransaction = action(async (req) => ({ transaction: await service.reverseTransaction(req.params.kind, req.params.id, req.body, req.user.username) }), "Entry reversed; original history preserved.");
export const adjustBill = action(async (req) => ({ bill: await service.adjustBill(req.params.id, req.body, req.user.username) }), "Bill adjustment recorded.", 201);
export const getTransactionDetails = action(async (req) => {
  const { kind, id } = req.params;
  if (!["receipt", "payout"].includes(kind)) fail("Invalid transaction type.");
  const record = await model.recordById(kind, service.validId(id)); if (!record) fail("Transaction not found.", 404);
  const bill = kind === "payout" ? await model.getBill(record.bill_id) : null;
  const profile = await model.profileForLedger(kind === "receipt" ? "student" : "teacher", kind === "receipt" ? record.student_id : bill.teacher_id);
  const allocations = kind === "receipt" ? (await model.allocationsForStudent(record.student_id)).filter((row) => row.receipt_id === id) : [];
  return { transaction: { ...record, _id: record.id, type: kind, number: record.receipt_number || record.payout_number, party_name: profile.name, party_code: profile.public_id }, bill, allocations };
});

export const editBill = action(async (req) => ({ bill: await service.editBill(req.params.id, req.body, req.user.username) }), "Fee entry updated; original preserved in history.");
export const editTransaction = action(async (req) => ({ transaction: await service.editTransaction(req.params.kind, req.params.id, req.body, req.user.username) }), "Payment updated; original preserved in history.");

export const deleteStudentLedger = action(async (req) => service.deleteStudentLedger(req.params.id, req.body, req.user.username), "Student financial records deleted. Row removed; audit history preserved.");

export const deleteTeacherLedger = action(async (req) => service.deleteTeacherLedger(req.params.id, req.body, req.user.username), "Teacher financial records deleted. Row removed; history preserved.");
