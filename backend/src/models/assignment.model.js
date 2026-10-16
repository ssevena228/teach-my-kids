import { ensurePortalAccount } from "./portal-account.model.js";
import { query, withTransaction } from "../config/db.js";
import { booleanValue, newId } from "../utils/database.js";

export const ACTIVE_ASSIGNMENT_STATUSES = ["tutor_assigned", "demo_scheduled", "demo_rescheduled", "demo_completed", "awaiting_feedback", "tuition_started", "paused"];

const mapHistory = (row) => ({ from: row.from_status, to: row.to_status, note: row.note || "", changedBy: row.changed_by, changedAt: row.changed_at });
const mapAssignment = (row) => row && ({
  _id: row.id, id: row.id,
  studentEnquiryId: row.student_name ? { _id: row.student_enquiry_id, portalId: row.student_portal_id || null, fullName: row.student_name, guardianName: row.student_guardian_name, contactNumber: row.student_contact_number, email: row.student_email, schoolName: row.student_school_name, educationBoard: row.student_education_board, classGrade: row.student_class_grade, subjectSelection: row.student_subject_selection, subjects: row.student_subjects || [], tuitionMode: row.student_tuition_mode, preferredBatchTime: row.student_preferred_batch_time, addressLine: row.student_address_line, locality: row.student_locality, city: row.student_city, state: row.student_state, pincode: row.student_pincode, status: row.student_status } : row.student_enquiry_id,
  tutorId: row.tutor_name ? { _id: row.tutor_id, portalId: row.tutor_portal_id || null, fullName: row.tutor_name, mobileNumber: row.tutor_mobile_number, email: row.tutor_email, gender: row.tutor_gender, highestQualification: row.tutor_highest_qualification, teachingExperience: row.tutor_teaching_experience, specificTopics: row.tutor_specific_topics, verificationStatus: row.tutor_verification_status, availabilityStatus: row.tutor_availability_status } : row.tutor_id,
  subjects: row.subjects || [], tuitionMode: row.tuition_mode, status: row.status, active: booleanValue(row.active),
  demoScheduledAt: row.demo_scheduled_at, tuitionStartedAt: row.tuition_started_at, agreedFee: row.agreed_fee,
  gstRate: row.gst_rate, gstMode: row.gst_mode, baseFee: row.base_fee, gstAmount: row.gst_amount, parentTotal: row.parent_total, platformMargin: row.platform_margin,
  tutorFee: row.tutor_fee, feeCycle: row.fee_cycle, tutorCommission: row.tutor_commission,
  commissionCycle: row.commission_cycle, commissionNotes: row.commission_notes || "", effectiveFrom: row.effective_from,
  endedAt: row.ended_at, endReason: row.end_reason || "", previousAssignmentId: row.previous_assignment_id,
  notes: row.notes || "", assignedBy: row.assigned_by, history: row.history || [], createdAt: row.created_at, updatedAt: row.updated_at,
});

const hydrate = async (rows, { includeHistory = true } = {}) => {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id); const placeholders = ids.map(() => "?").join(",");
  const [subjects, histories] = await Promise.all([
    query(`SELECT assignment_id, subject_name FROM assignment_subjects WHERE assignment_id IN (${placeholders}) ORDER BY sort_order`, ids),
    includeHistory ? query(`SELECT assignment_id,from_status,to_status,note,changed_by,changed_at FROM assignment_history WHERE assignment_id IN (${placeholders}) ORDER BY changed_at,id`, ids) : [],
  ]);
  const group = (items, mapper) => items.reduce((map, item) => map.set(item.assignment_id, [...(map.get(item.assignment_id) || []), mapper(item)]), new Map());
  const bySubjects = group(subjects, (row) => row.subject_name); const byHistory = group(histories, mapHistory);
  return rows.map((row) => mapAssignment({ ...row, subjects: bySubjects.get(row.id) || [], history: byHistory.get(row.id) || [] }));
};

const executor = (connection) => connection ? async (sql, params = []) => (await connection.execute(sql, params))[0] : query;

export const findAssignmentById = async (id, { activeOnly = false, connection = null, forUpdate = false } = {}) => {
  const rows = await executor(connection)(`SELECT * FROM assignments WHERE id=? ${activeOnly ? "AND active=1" : ""} ${forUpdate ? "FOR UPDATE" : ""}`, [id]);
  return (await hydrate(rows))[0] || null;
};
export const createAssignmentRecord = async (data, connection) => {
  if (!connection) {
    const created = await withTransaction((transaction) => createAssignmentRecord(data, transaction));
    return findAssignmentById(created._id);
  }
  await ensurePortalAccount({ role: "student", profileId: data.studentEnquiryId, approvedBy: data.assignedBy }, connection);
  const id = data.id || newId(); const run = executor(connection);
  await run(`INSERT INTO assignments (id,student_enquiry_id,tutor_id,tuition_mode,status,active,demo_scheduled_at,tuition_started_at,agreed_fee,tutor_fee,fee_cycle,tutor_commission,commission_cycle,commission_notes,effective_from,ended_at,end_reason,previous_assignment_id,notes,assigned_by,gst_rate,gst_mode,base_fee,gst_amount,parent_total,platform_margin)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [id,data.studentEnquiryId,data.tutorId,data.tuitionMode,data.status,data.active ?? true,data.demoScheduledAt || null,data.tuitionStartedAt || null,data.agreedFee ?? null,data.tutorFee ?? null,data.feeCycle || "monthly",data.tutorCommission ?? null,data.commissionCycle || "one_time",data.commissionNotes || null,data.effectiveFrom || new Date(),data.endedAt || null,data.endReason || null,data.previousAssignmentId || null,data.notes || null,data.assignedBy,data.gstRate ?? 0,data.gstMode || "exclusive",data.baseFee ?? null,data.gstAmount ?? null,data.parentTotal ?? null,data.platformMargin ?? null]);
  for (const [index, subject] of (data.subjects || []).entries()) await run("INSERT INTO assignment_subjects (assignment_id,subject_name,sort_order) VALUES (?,?,?)", [id,subject,index]);
  for (const item of (data.history || [])) await run("INSERT INTO assignment_history (assignment_id,from_status,to_status,note,changed_by,changed_at) VALUES (?,?,?,?,?,?)", [id,item.from || null,item.to,item.note || null,item.changedBy,item.changedAt || new Date()]);
  return { _id: id, id, ...data };
};

export const updateAssignmentRecord = async (id, changes, history, connection) => {
  const columns = { gstRate: "gst_rate", gstMode: "gst_mode", baseFee: "base_fee", gstAmount: "gst_amount", parentTotal: "parent_total", platformMargin: "platform_margin", status: "status", active: "active", demoScheduledAt: "demo_scheduled_at", tuitionStartedAt: "tuition_started_at", agreedFee: "agreed_fee", tutorFee: "tutor_fee", feeCycle: "fee_cycle", tutorCommission: "tutor_commission", commissionCycle: "commission_cycle", commissionNotes: "commission_notes", endedAt: "ended_at", endReason: "end_reason" };
  const entries = Object.entries(columns).filter(([key]) => changes[key] !== undefined);
  const run = executor(connection);
  if (entries.length) await run(`UPDATE assignments SET ${entries.map(([, column]) => `${column}=?`).join(",")} WHERE id=?`, [...entries.map(([key]) => changes[key]), id]);
  if (history) await run("INSERT INTO assignment_history (assignment_id,from_status,to_status,note,changed_by,changed_at) VALUES (?,?,?,?,?,?)", [id,history.from || null,history.to,history.note || null,history.changedBy,history.changedAt || new Date()]);
  return connection ? { _id: id, id, ...changes } : findAssignmentById(id);
};

export const countActiveAssignmentsForTutor = async (tutorId, connection = null) => Number((await executor(connection)("SELECT COUNT(*) AS count FROM assignments WHERE tutor_id=? AND active=1", [tutorId]))[0].count);

export const listAssignmentsForStudent = async (studentId) => hydrate(await query(`SELECT a.*,tr.full_name tutor_name,tr.mobile_number tutor_mobile_number,tr.email tutor_email,tr.gender tutor_gender,tr.highest_qualification tutor_highest_qualification,tr.teaching_experience tutor_teaching_experience,tr.specific_topics tutor_specific_topics,tr.verification_status tutor_verification_status,tr.availability_status tutor_availability_status,pa.login_id tutor_portal_id FROM assignments a JOIN teacher_registrations tr ON tr.id=a.tutor_id LEFT JOIN portal_accounts pa ON pa.teacher_id=tr.id WHERE a.student_enquiry_id=? ORDER BY a.created_at DESC`, [studentId]));
export const listAssignmentsForTutor = async (tutorId) => hydrate(await query(`SELECT a.*,sr.full_name student_name,sr.guardian_name student_guardian_name,sr.contact_number student_contact_number,sr.email student_email,sr.school_name student_school_name,sr.education_board student_education_board,sr.class_grade student_class_grade,sr.subject_selection student_subject_selection,sr.tuition_mode student_tuition_mode,sr.preferred_batch_time student_preferred_batch_time,sr.address_line student_address_line,sr.locality student_locality,sr.city student_city,sr.state student_state,sr.pincode student_pincode,sr.status student_status,pa.login_id student_portal_id FROM assignments a JOIN student_registrations sr ON sr.id=a.student_enquiry_id LEFT JOIN portal_accounts pa ON pa.student_id=sr.id WHERE a.tutor_id=? ORDER BY a.created_at DESC`, [tutorId]));

export const activeAssignmentsForStudents = async (studentIds) => {
  if (!studentIds.length) return [];
  const placeholders = studentIds.map(() => "?").join(",");
  return hydrate(await query(`SELECT a.*,tr.full_name tutor_name,tr.mobile_number tutor_mobile_number,pa.login_id tutor_portal_id FROM assignments a JOIN teacher_registrations tr ON tr.id=a.tutor_id LEFT JOIN portal_accounts pa ON pa.teacher_id=tr.id WHERE a.student_enquiry_id IN (${placeholders}) AND a.active=1`, studentIds), { includeHistory: false });
};
export const dashboardAssignmentData = async (now, nextSevenDays) => {
  const [counts, rows] = await Promise.all([
    query(`SELECT COUNT(*) total, SUM(status='tuition_started') tuition_count, SUM(status IN ('demo_scheduled','demo_rescheduled') AND demo_scheduled_at>=?) demo_count FROM assignments WHERE active=1`, [now]),
    query(`SELECT a.*,sr.full_name student_name,tr.full_name tutor_name FROM assignments a JOIN student_registrations sr ON sr.id=a.student_enquiry_id JOIN teacher_registrations tr ON tr.id=a.tutor_id WHERE a.active=1 AND a.status IN ('demo_scheduled','demo_rescheduled') AND a.demo_scheduled_at BETWEEN ? AND ? ORDER BY a.demo_scheduled_at LIMIT 5`, [now,nextSevenDays]),
  ]);
  return { counts: counts[0], upcomingDemos: await hydrate(rows, { includeHistory: false }) };
};

// One batched lookup for the teacher table, including every active student's public ID.
export const activeStudentsForTutors = async (tutorIds) => {
  if (!tutorIds.length) return [];
  const placeholders = tutorIds.map(() => "?").join(",");
  return query(`SELECT a.tutor_id,a.id assignment_id,a.student_enquiry_id student_id,a.status,sr.full_name,pa.login_id portal_id
    FROM assignments a JOIN student_registrations sr ON sr.id=a.student_enquiry_id
    LEFT JOIN portal_accounts pa ON pa.student_id=sr.id
    WHERE a.tutor_id IN (${placeholders}) AND a.active=1 ORDER BY sr.full_name,a.id`, tutorIds);
};
