import { query, withTransaction } from "../config/db.js";
import { dateOnly, paise, rupees, todayInIndia } from "../services/finance-calculation.service.js";

export const run = (connection, sql, params = []) => connection ? connection.execute(sql, params).then(([rows]) => rows) : query(sql, params);
export const billingSettings = async (studentId, connection) => (await run(connection, "SELECT * FROM finance_billing_settings WHERE student_id=?", [studentId]))[0] || { cycle: "calendar", due_day: 25, partial_rule: "prorata" };
export const lockStudent = async (studentId, connection) => (await run(connection, "SELECT id FROM student_registrations WHERE id=? FOR UPDATE", [studentId]))[0];
export const assignmentForBilling = async (assignmentId, connection) => (await run(connection, `SELECT a.*,sr.full_name student_name,tr.full_name teacher_name,sp.login_id student_code,tp.login_id teacher_code
  FROM assignments a JOIN student_registrations sr ON sr.id=a.student_enquiry_id JOIN teacher_registrations tr ON tr.id=a.tutor_id
  LEFT JOIN portal_accounts sp ON sp.student_id=sr.id LEFT JOIN portal_accounts tp ON tp.teacher_id=tr.id WHERE a.id=?`, [assignmentId]))[0];
export const billingAssignments = async (studentId, connection) => run(connection, `SELECT a.*,tr.full_name teacher_name,tp.login_id teacher_code FROM assignments a
  JOIN teacher_registrations tr ON tr.id=a.tutor_id LEFT JOIN portal_accounts tp ON tp.teacher_id=tr.id
  WHERE a.student_enquiry_id=? AND a.tuition_started_at IS NOT NULL AND a.agreed_fee IS NOT NULL ORDER BY a.effective_from DESC`, [studentId]);

const billJoins = `FROM finance_bills b
 LEFT JOIN (SELECT bill_id,SUM(IF(kind='credit',-total_amount,total_amount)) total_delta,SUM(IF(kind='credit',-base_amount,base_amount)) base_delta,SUM(IF(kind='credit',-gst_amount,gst_amount)) gst_delta FROM finance_adjustments GROUP BY bill_id) adj ON adj.bill_id=b.id
 LEFT JOIN (SELECT fa.bill_id,SUM(fa.amount) paid FROM finance_allocations fa JOIN finance_receipts r ON r.id=fa.receipt_id WHERE r.reversed_at IS NULL GROUP BY fa.bill_id) receipts ON receipts.bill_id=b.id
 LEFT JOIN (SELECT bill_id,SUM(amount) paid FROM finance_payouts WHERE reversed_at IS NULL GROUP BY bill_id) payouts ON payouts.bill_id=b.id`;
const total = "(b.total_amount+COALESCE(adj.total_delta,0))";
const balance = `(${total}-COALESCE(receipts.paid,0))`;
const state = `CASE WHEN b.status<>'issued' THEN b.status WHEN ${balance}=0 THEN 'paid' WHEN b.due_date<? THEN 'overdue' WHEN COALESCE(receipts.paid,0)>0 THEN 'partially_paid' ELSE 'unpaid' END`;
const billSelect = `SELECT b.*,COALESCE(adj.total_delta,0) adjustment_total,COALESCE(adj.base_delta,0) adjustment_base,COALESCE(adj.gst_delta,0) adjustment_gst,
 ${total} net_total,COALESCE(receipts.paid,0) paid_amount,${balance} balance,COALESCE(payouts.paid,0) payout_paid,(b.tutor_payable-COALESCE(payouts.paid,0)) payout_balance ${billJoins}`;
const mapBill = (row) => {
  const bill = { ...row, _id: row.id, period_start: dateOnly(row.period_start), period_end: dateOnly(row.period_end), due_date: dateOnly(row.due_date) };
  bill.payment_status = row.status !== "issued" ? row.status : Number(row.balance) === 0 ? "paid" : bill.due_date < todayInIndia() ? "overdue" : Number(row.paid_amount) > 0 ? "partially_paid" : "unpaid";
  return bill;
};
export const getBill = async (id, connection) => { const row = (await run(connection, `${billSelect} WHERE b.id=?`, [id]))[0]; return row ? mapBill(row) : null; };
export const studentBills = async (id, connection) => (await run(connection, `${billSelect} WHERE b.student_id=? ORDER BY b.due_date,b.created_at,b.id`, [id])).map(mapBill);
export const teacherBills = async (id, connection) => (await run(connection, `${billSelect} WHERE b.teacher_id=? ORDER BY b.period_start DESC,b.created_at DESC`, [id])).map(mapBill);
const searchLike = (search) => `%${search.replace(/[\\%_]/g, "\\$&")}%`;
export const listBills = async ({ month, status, search, page, limit }) => {
  const conditions = [], params = [];
  if (month) { conditions.push("DATE_FORMAT(b.period_start,'%Y-%m')=?"); params.push(month); }
  if (status) { conditions.push(`(${state})=?`); params.push(todayInIndia(), status); }
  if (search) { conditions.push("(b.student_name LIKE ? OR b.student_code LIKE ? OR b.teacher_name LIKE ? OR b.teacher_code LIKE ? OR b.bill_number LIKE ?)"); params.push(...Array(5).fill(searchLike(search))); }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [items, count] = await Promise.all([run(null, `${billSelect} ${where} ORDER BY b.created_at DESC,b.id DESC LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]), run(null, `SELECT COUNT(*) count ${billJoins} ${where}`, params)]);
  return { items: items.map(mapBill), pagination: { page, limit, total: Number(count[0].count) } };
};
export const receiptsForStudent = async (id, connection) => (await run(connection, `SELECT r.*,COALESCE(a.allocated,0) allocated_amount,(r.amount-COALESCE(a.allocated,0)) available_amount FROM finance_receipts r
 LEFT JOIN (SELECT receipt_id,SUM(amount) allocated FROM finance_allocations GROUP BY receipt_id) a ON a.receipt_id=r.id WHERE r.student_id=? ORDER BY r.payment_date DESC,r.created_at DESC`, [id])).map((row) => ({ ...row, _id: row.id, payment_date: dateOnly(row.payment_date) }));
export const allocationsForStudent = (id, connection) => run(connection, `SELECT a.*,b.bill_number,r.receipt_number,r.reversed_at FROM finance_allocations a JOIN finance_receipts r ON r.id=a.receipt_id JOIN finance_bills b ON b.id=a.bill_id WHERE r.student_id=? ORDER BY a.allocated_at`, [id]);
export const billHistory = async (id, connection) => {
  const [adjustments, payments, payouts] = await Promise.all([
    run(connection, "SELECT * FROM finance_adjustments WHERE bill_id=? ORDER BY created_at,id", [id]),
    run(connection, "SELECT r.*,a.amount allocated_amount FROM finance_receipts r JOIN finance_allocations a ON a.receipt_id=r.id WHERE a.bill_id=? ORDER BY r.payment_date,r.created_at", [id]),
    run(connection, "SELECT * FROM finance_payouts WHERE bill_id=? ORDER BY payment_date,created_at", [id]),
  ]);
  return { adjustments, payments: payments.map((row) => ({ ...row, payment_date: dateOnly(row.payment_date) })), payouts: payouts.map((row) => ({ ...row, payment_date: dateOnly(row.payment_date) })) };
};
export const profileForLedger = async (role, id, connection) => (await run(connection, role === "student" ?
  "SELECT sr.id,sr.full_name name,sr.contact_number phone,sr.email,pa.login_id public_id FROM student_registrations sr LEFT JOIN portal_accounts pa ON pa.student_id=sr.id WHERE sr.id=?" :
  "SELECT tr.id,tr.full_name name,tr.mobile_number phone,tr.email,pa.login_id public_id FROM teacher_registrations tr LEFT JOIN portal_accounts pa ON pa.teacher_id=tr.id WHERE tr.id=?", [id]))[0];

export const ledgerTotals = (bills, receipts = []) => {
  const issued = bills.filter((bill) => bill.status === "issued");
  const sum = (rows, key) => rupees(rows.reduce((value, row) => value + paise(row[key] || 0), 0n));
  return { billed: sum(issued, "net_total"), paid: sum(issued, "paid_amount"), outstanding: sum(issued, "balance"),
    tutorPayable: sum(issued, "tutor_payable"), payoutPaid: sum(issued, "payout_paid"), payoutPending: sum(issued, "payout_balance"),
    received: sum(receipts.filter((receipt) => !receipt.reversed_at), "amount"), advance: sum(receipts.filter((receipt) => !receipt.reversed_at), "available_amount") };
};
export const overview = async (month) => withTransaction(async (connection) => {
  const [bills, receipts, payouts, advance] = await Promise.all([
    run(connection,`SELECT COALESCE(SUM(IF(DATE_FORMAT(b.period_start,'%Y-%m')=?,${total},0)),0) billed,
     COALESCE(SUM(IF(DATE_FORMAT(b.period_start,'%Y-%m')=?,b.gst_amount+COALESCE(adj.gst_delta,0),0)),0) gst,
     COALESCE(SUM(IF(DATE_FORMAT(b.period_start,'%Y-%m')=?,b.base_fee+COALESCE(adj.base_delta,0)-b.tutor_payable,0)),0) platform_margin,
     COALESCE(SUM(${balance}),0) outstanding,COALESCE(SUM(IF(b.due_date<?,${balance},0)),0) overdue,
     COALESCE(SUM(b.tutor_payable-COALESCE(payouts.paid,0)),0) payout_pending ${billJoins} WHERE b.status='issued'`, [month, month, month, todayInIndia()]),
    run(connection,"SELECT COALESCE(SUM(amount),0) collected FROM finance_receipts WHERE reversed_at IS NULL AND DATE_FORMAT(payment_date,'%Y-%m')=?", [month]),
    run(connection,"SELECT COALESCE(SUM(amount),0) payout_paid FROM finance_payouts WHERE reversed_at IS NULL AND DATE_FORMAT(payment_date,'%Y-%m')=?", [month]),
    run(connection,"SELECT COALESCE(SUM(r.amount-COALESCE(a.allocated,0)),0) advances FROM finance_receipts r LEFT JOIN (SELECT receipt_id,SUM(amount) allocated FROM finance_allocations GROUP BY receipt_id) a ON a.receipt_id=r.id WHERE r.reversed_at IS NULL"),
  ]);
  return { ...bills[0], ...receipts[0], ...payouts[0], ...advance[0], month, asOf: todayInIndia() };
});

export const listParties = async (role, { search, page, limit, includeArchived = false }) => {
  const student = role === "student";
  const table = student ? "student_registrations" : "teacher_registrations", column = student ? "student_id" : "teacher_id";
  const summary = `SELECT b.${column} party_id,SUM(${total}) billed,SUM(b.base_fee+COALESCE(adj.base_delta,0)) tuition_base,SUM(b.gst_amount+COALESCE(adj.gst_delta,0)) gst_total,SUM(b.base_fee+COALESCE(adj.base_delta,0)-b.tutor_payable) commission,SUM(COALESCE(receipts.paid,0)) paid,SUM(${balance}) outstanding,SUM(b.tutor_payable) payable,SUM(COALESCE(payouts.paid,0)) payout_paid,SUM(b.tutor_payable-COALESCE(payouts.paid,0)) payout_pending ${billJoins} WHERE b.status='issued' GROUP BY b.${column}`;
  const receiptSummary = student ? `LEFT JOIN (SELECT r.student_id,SUM(r.amount) received,SUM(r.amount-COALESCE(a.allocated,0)) advance FROM finance_receipts r LEFT JOIN (SELECT receipt_id,SUM(amount) allocated FROM finance_allocations GROUP BY receipt_id) a ON a.receipt_id=r.id WHERE r.reversed_at IS NULL GROUP BY r.student_id) receipt_totals ON receipt_totals.student_id=party.id` : "";
  const from = `FROM ${table} party LEFT JOIN portal_accounts pa ON pa.${column}=party.id LEFT JOIN (${summary}) totals ON totals.party_id=party.id ${receiptSummary}`;
  const history = `EXISTS (SELECT 1 FROM finance_bills history_bill WHERE history_bill.${column}=party.id)${student ? " OR EXISTS (SELECT 1 FROM finance_receipts history_receipt WHERE history_receipt.student_id=party.id)" : ""}`;
  const where = `WHERE ${!includeArchived ? `NOT EXISTS (SELECT 1 FROM ${student ? "finance_student_archives" : "finance_teacher_archives"} archive WHERE archive.${column}=party.id) AND` : ""} (party.deleted_at IS NULL OR ${history}) ${search ? "AND (party.full_name LIKE ? OR LOWER(pa.login_id) LIKE LOWER(?))" : ""}`;
  const params = search ? [searchLike(search), searchLike(search)] : [];
  const [rows, counts] = await Promise.all([
    query(`SELECT party.id,party.full_name,pa.login_id public_id,${student ? "COALESCE(receipt_totals.received,0) received,COALESCE(receipt_totals.advance,0) advance," : ""}COALESCE(totals.billed,0) billed,COALESCE(totals.tuition_base,0) tuition_base,COALESCE(totals.gst_total,0) gst_total,COALESCE(totals.commission,0) commission,COALESCE(totals.paid,0) paid,COALESCE(totals.outstanding,0) outstanding,COALESCE(totals.payable,0) payable,COALESCE(totals.payout_paid,0) payout_paid,COALESCE(totals.payout_pending,0) payout_pending ${from} ${where} ORDER BY party.full_name,party.id LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]),
    query(`SELECT COUNT(*) count ${from} ${where}`, params),
  ]);
  const terms = rows.length ? await query(`SELECT a.id assignment_id,a.student_enquiry_id student_id,a.tutor_id teacher_id,sr.full_name student_name,tr.full_name teacher_name,a.agreed_fee,a.tutor_fee,a.fee_cycle,a.gst_rate,a.gst_mode,a.tuition_started_at FROM assignments a JOIN student_registrations sr ON sr.id=a.student_enquiry_id JOIN teacher_registrations tr ON tr.id=a.tutor_id WHERE a.active=1 AND a.status='tuition_started' AND a.${student ? "student_enquiry_id" : "tutor_id"} IN (${rows.map(() => "?").join(",")}) ORDER BY a.tuition_started_at,a.id`, rows.map((row) => row.id)) : [];
  return { items: rows.map((row) => ({ ...row, _id: row.id, agreed_terms: terms.filter((term) => (student ? term.student_id : term.teacher_id) === row.id).map((term) => ({ ...term, tuition_started_at: dateOnly(term.tuition_started_at) })) })), pagination: { page, limit, total: Number(counts[0].count) } };
};
export const listTransactions = async ({ month, search, page, limit }) => {
  const union = `SELECT r.id,r.receipt_number number,'receipt' type,r.student_id,sp.full_name party_name,pa.login_id party_code,r.amount,r.payment_date,r.mode,r.reference,r.note,r.recorded_by,r.created_at,r.reversed_at,r.reversed_by,r.reversal_reason FROM finance_receipts r JOIN student_registrations sp ON sp.id=r.student_id LEFT JOIN portal_accounts pa ON pa.student_id=sp.id
    UNION ALL SELECT p.id,p.payout_number number,'payout' type,b.teacher_id student_id,b.teacher_name party_name,b.teacher_code party_code,p.amount,p.payment_date,p.mode,p.reference,p.note,p.recorded_by,p.created_at,p.reversed_at,p.reversed_by,p.reversal_reason FROM finance_payouts p JOIN finance_bills b ON b.id=p.bill_id`;
  const conditions = [], params = [];
  if (month) { conditions.push("DATE_FORMAT(payment_date,'%Y-%m')=?"); params.push(month); }
  if (search) { conditions.push("(party_name LIKE ? OR party_code LIKE ? OR number LIKE ? OR reference LIKE ?)"); params.push(...Array(4).fill(searchLike(search))); }
  const from = `FROM (${union}) transactions ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}`;
  const [rows, counts] = await Promise.all([query(`SELECT * ${from} ORDER BY payment_date DESC,created_at DESC,id DESC LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]), query(`SELECT COUNT(*) count ${from}`, params)]);
  return { items: rows.map((row) => ({ ...row, _id: row.id, payment_date: dateOnly(row.payment_date) })), pagination: { page, limit, total: Number(counts[0].count) } };
};

const tables = { bill: "finance_bills", receipt: "finance_receipts", payout: "finance_payouts", adjustment: "finance_adjustments" };
export const recordById = async (kind, id, connection) => (await run(connection, `SELECT * FROM ${tables[kind]} WHERE id=?`, [id]))[0];
export const recordByKey = async (kind, key, connection) => (await run(connection, `SELECT * FROM ${tables[kind]} WHERE idempotency_key=?`, [key]))[0];
export const insertRecord = async (kind, data, connection) => {
  const columns = Object.keys(data);
  await run(connection, `INSERT INTO ${tables[kind]} (${columns.join(",")}) VALUES (${columns.map(() => "?").join(",")})`, Object.values(data));
};
export const updateRecord = async (kind, id, data, connection) => {
  const columns = Object.keys(data);
  await run(connection, `UPDATE ${tables[kind]} SET ${columns.map((key) => `${key}=?`).join(",")} WHERE id=?`, [...Object.values(data), id]);
};
export const lockAssignment = (id, connection) => run(connection, "SELECT id FROM assignments WHERE id=? FOR UPDATE", [id]);
export const overlappingBill = async (studentId, start, end, connection) => (await run(connection, "SELECT id FROM finance_bills WHERE student_id=? AND status<>'void' AND period_start<=? AND period_end>=? LIMIT 1", [studentId, end, start]))[0];
export const saveSettings = (id, input, actor, connection) => run(connection, `INSERT INTO finance_billing_settings (student_id,cycle,due_day,partial_rule,updated_by) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE cycle=VALUES(cycle),due_day=VALUES(due_day),partial_rule=VALUES(partial_rule),updated_by=VALUES(updated_by)`, [id, input.cycle, input.dueDay, input.partialRule, actor]);
export const addAllocation = (receiptId, billId, amount, actor, connection) => run(connection, `INSERT INTO finance_allocations (receipt_id,bill_id,amount,allocated_by) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE amount=amount+VALUES(amount),allocated_by=VALUES(allocated_by),allocated_at=CURRENT_TIMESTAMP(3)`, [receiptId, billId, amount, actor]);
export const setRecordReversal = (kind, id, reason, actor, connection) => run(connection, `UPDATE ${tables[kind]} SET reversed_at=CURRENT_TIMESTAMP(3),reversed_by=?,reversal_reason=? WHERE id=? AND reversed_at IS NULL`, [actor, reason, id]);

export const payoutsForTeacher = async (id, connection) => (await run(connection, "SELECT p.* FROM finance_payouts p JOIN finance_bills b ON b.id=p.bill_id WHERE b.teacher_id=? ORDER BY p.payment_date DESC,p.created_at DESC", [id])).map((row) => ({ ...row, payment_date: dateOnly(row.payment_date) }));

export const archiveStudentLedger = (id, reason, actor, connection) => run(connection, "INSERT INTO finance_student_archives (student_id,archived_by,reason) VALUES (?,?,?) ON DUPLICATE KEY UPDATE student_id=VALUES(student_id)", [id, actor, reason]);
export const restoreStudentLedger = (id, connection) => run(connection, "DELETE FROM finance_student_archives WHERE student_id=?", [id]);
export const archiveTeacherLedger = (id, reason, actor, connection) => run(connection, "INSERT INTO finance_teacher_archives (teacher_id,archived_by,reason) VALUES (?,?,?) ON DUPLICATE KEY UPDATE teacher_id=VALUES(teacher_id)", [id, actor, reason]);
export const restoreTeacherLedger = (id, connection) => run(connection, "DELETE FROM finance_teacher_archives WHERE teacher_id=?", [id]);
