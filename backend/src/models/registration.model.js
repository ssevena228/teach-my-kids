import { ensureTeacherSuspensionAllowed } from "./teacher-assignment-guard.model.js";
import { assertTeacherEmailAvailable, ensurePortalAccount } from "./portal-account.model.js";
import { query, withTransaction } from "../config/db.js";
import { booleanValue, newId } from "../utils/database.js";

export const STUDENT_STATUSES = ["new", "contacted", "interested", "follow_up", "tutor_shortlisting", "teacher_assigned", "demo_scheduled", "demo_completed", "tuition_started", "on_hold", "not_interested", "closed"];
export const TUTOR_VERIFICATION_STATUSES = ["pending_review", "verified", "rejected", "suspended"];
export const TUTOR_AVAILABILITY_STATUSES = ["available", "partially_available", "fully_occupied", "temporarily_unavailable", "inactive"];
export const LEAD_SOURCES = ["website", "phone", "whatsapp", "walk_in", "referral", "other"];

const mapHistory = (row) => ({ from: row.from_status, to: row.to_status, note: row.note || "", changedBy: row.changed_by, changedAt: row.changed_at });
const mapResume = (row) => row ? ({ provider: row.provider, storedName: row.stored_name || "", fileId: row.file_id || "", originalName: row.original_name, mimeType: row.mime_type, size: Number(row.size) }) : undefined;
const mapStudent = (row) => row && ({
  _id: row.id, id: row.id, fullName: row.full_name, guardianName: row.guardian_name, contactNumber: row.contact_number,
  email: row.email, schoolName: row.school_name, educationBoard: row.education_board, classGrade: row.class_grade,
  subjectSelection: row.subject_selection, subjects: row.subjects || [], tuitionMode: row.tuition_mode,
  addressLine: row.address_line, locality: row.locality, city: row.city, state: row.state, pincode: row.pincode,
  preferredBatchTime: row.preferred_batch_time, requestedTutorId: row.requested_tutor_id,
  requestedTutorName: row.requested_tutor_name || "", status: row.status, leadSource: row.lead_source,
  nextFollowUpAt: row.next_follow_up_at, internalNotes: row.internal_notes || "", createdBy: row.created_by,
  contactConsent: booleanValue(row.contact_consent), consentRecordedAt: row.consent_recorded_at,
  statusHistory: row.status_history || [], deletedAt: row.deleted_at, deletedBy: row.deleted_by,
  createdAt: row.created_at, updatedAt: row.updated_at,
});
const mapTeacher = (row) => row && ({
  _id: row.id, id: row.id, fullName: row.full_name, mobileNumber: row.mobile_number, email: row.email,
  gender: row.gender, highestQualification: row.highest_qualification, teachingExperience: row.teaching_experience,
  subjects: row.subjects || [], specificTopics: row.specific_topics || "", classesHandled: row.classes || [],
  currentAddress: row.current_address, addressLocality: row.address_locality, addressCity: row.address_city,
  addressState: row.address_state, addressPincode: row.address_pincode, preferredLocations: row.locations || [],
  teachingModes: row.modes || [], expectedFee: row.expected_fee, expectedFeeCycle: row.expected_fee_cycle || "hourly", feeNegotiable: booleanValue(row.fee_negotiable),
  mobileVerified: booleanValue(row.mobile_verified), resume: row.resume,
  verificationStatus: row.verification_status, availabilityStatus: row.availability_status,
  leadSource: row.lead_source, internalNotes: row.internal_notes || "", createdBy: row.created_by,
  contactConsent: booleanValue(row.contact_consent), consentRecordedAt: row.consent_recorded_at,
  statusHistory: row.status_history || [], deletedAt: row.deleted_at, deletedBy: row.deleted_by,
  createdAt: row.created_at, updatedAt: row.updated_at,
});

const grouped = (rows, idField, valueMapper) => rows.reduce((map, row) => map.set(row[idField], [...(map.get(row[idField]) || []), valueMapper(row)]), new Map());

const hydrateStudents = async (rows, { includeHistory = true } = {}) => {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id); const placeholders = ids.map(() => "?").join(",");
  const [subjects, histories] = await Promise.all([
    query(`SELECT student_id, subject_name FROM student_registration_subjects WHERE student_id IN (${placeholders}) ORDER BY sort_order`, ids),
    includeHistory ? query(`SELECT student_id, from_status, to_status, note, changed_by, changed_at FROM student_status_history WHERE student_id IN (${placeholders}) ORDER BY changed_at, id`, ids) : [],
  ]);
  const bySubject = grouped(subjects, "student_id", (row) => row.subject_name);
  const byHistory = grouped(histories, "student_id", mapHistory);
  return rows.map((row) => mapStudent({ ...row, subjects: bySubject.get(row.id) || [], status_history: byHistory.get(row.id) || [] }));
};

const hydrateTeachers = async (rows, { includeHistory = true, includePrivateResume = true } = {}) => {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id); const placeholders = ids.map(() => "?").join(",");
  const [subjects, classes, locations, modes, resumes, histories] = await Promise.all([
    query(`SELECT teacher_id, subject_name FROM teacher_subjects WHERE teacher_id IN (${placeholders}) ORDER BY sort_order`, ids),
    query(`SELECT teacher_id, class_name FROM teacher_classes WHERE teacher_id IN (${placeholders}) ORDER BY sort_order`, ids),
    query(`SELECT teacher_id, location FROM teacher_preferred_locations WHERE teacher_id IN (${placeholders}) ORDER BY sort_order`, ids),
    query(`SELECT teacher_id, teaching_mode FROM teacher_teaching_modes WHERE teacher_id IN (${placeholders}) ORDER BY sort_order`, ids),
    query(`SELECT * FROM teacher_resumes WHERE teacher_id IN (${placeholders})`, ids),
    includeHistory ? query(`SELECT teacher_id, from_status, to_status, note, changed_by, changed_at FROM teacher_status_history WHERE teacher_id IN (${placeholders}) ORDER BY changed_at, id`, ids) : [],
  ]);
  const bySubjects = grouped(subjects, "teacher_id", (row) => row.subject_name);
  const byClasses = grouped(classes, "teacher_id", (row) => row.class_name);
  const byLocations = grouped(locations, "teacher_id", (row) => row.location);
  const byModes = grouped(modes, "teacher_id", (row) => row.teaching_mode);
  const byResume = new Map(resumes.map((row) => [row.teacher_id, mapResume(row)]));
  const byHistory = grouped(histories, "teacher_id", mapHistory);
  return rows.map((row) => {
    const resume = byResume.get(row.id);
    if (resume && !includePrivateResume) { delete resume.storedName; delete resume.fileId; }
    return mapTeacher({ ...row, subjects: bySubjects.get(row.id) || [], classes: byClasses.get(row.id) || [], locations: byLocations.get(row.id) || [], modes: byModes.get(row.id) || [], resume, status_history: byHistory.get(row.id) || [] });
  });
};

const insertOrdered = async (connection, table, ownerColumn, ownerId, valueColumn, values) => {
  for (const [index, value] of (values || []).entries()) await connection.execute(`INSERT INTO ${table} (${ownerColumn}, ${valueColumn}, sort_order) VALUES (?, ?, ?)`, [ownerId, value, index]);
};
const insertHistory = async (connection, table, ownerColumn, ownerId, items) => {
  for (const item of (items || [])) await connection.execute(`INSERT INTO ${table} (${ownerColumn}, from_status, to_status, note, changed_by, changed_at) VALUES (?, ?, ?, ?, ?, ?)`, [ownerId, item.from || null, item.to, item.note || null, item.changedBy, item.changedAt || new Date()]);
};

export const createStudentRegistrationRecord = async (data) => {
  const id = newId();
  await withTransaction(async (connection) => {
    await connection.execute(`INSERT INTO student_registrations (id,full_name,guardian_name,contact_number,email,school_name,education_board,class_grade,subject_selection,tuition_mode,address_line,locality,city,state,pincode,preferred_batch_time,requested_tutor_id,requested_tutor_name,status,lead_source,next_follow_up_at,internal_notes,created_by,contact_consent,consent_recorded_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [id,data.fullName,data.guardianName,data.contactNumber,data.email,data.schoolName,data.educationBoard,data.classGrade,data.subjectSelection,data.tuitionMode,data.addressLine,data.locality,data.city,data.state,data.pincode,data.preferredBatchTime,data.requestedTutorId || null,data.requestedTutorName || null,data.status || "new",data.leadSource || "website",data.nextFollowUpAt || null,data.internalNotes || null,data.createdBy || "public",data.contactConsent,data.consentRecordedAt || null]);
    await insertOrdered(connection, "student_registration_subjects", "student_id", id, "subject_name", data.subjects);
    await insertHistory(connection, "student_status_history", "student_id", id, data.statusHistory);
  });
  return findStudentById(id);
};

export const createTeacherRegistrationRecord = async (data) => {
  const id = newId();
  await withTransaction(async (connection) => {
    await assertTeacherEmailAvailable(connection, data.email, id);
    await connection.execute(`INSERT INTO teacher_registrations (id,full_name,mobile_number,email,gender,highest_qualification,teaching_experience,specific_topics,current_address,address_locality,address_city,address_state,address_pincode,expected_fee,expected_fee_cycle,fee_negotiable,mobile_verified,verification_status,availability_status,lead_source,internal_notes,created_by,contact_consent,consent_recorded_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [id,data.fullName,data.mobileNumber,data.email,data.gender,data.highestQualification,data.teachingExperience,data.specificTopics || null,data.currentAddress,data.addressLocality,data.addressCity,data.addressState,data.addressPincode,data.expectedFee ?? null,data.expectedFeeCycle || "monthly",data.feeNegotiable,data.mobileVerified || false,data.verificationStatus || "pending_review",data.availabilityStatus || "available",data.leadSource || "website",data.internalNotes || null,data.createdBy || "public",data.contactConsent,data.consentRecordedAt || null]);
    await insertOrdered(connection, "teacher_subjects", "teacher_id", id, "subject_name", data.subjects);
    await insertOrdered(connection, "teacher_classes", "teacher_id", id, "class_name", data.classesHandled);
    await insertOrdered(connection, "teacher_preferred_locations", "teacher_id", id, "location", data.preferredLocations);
    await insertOrdered(connection, "teacher_teaching_modes", "teacher_id", id, "teaching_mode", data.teachingModes);
    if (data.resume) await connection.execute("INSERT INTO teacher_resumes (teacher_id,provider,stored_name,file_id,original_name,mime_type,size) VALUES (?,?,?,?,?,?,?)", [id,data.resume.provider,data.resume.storedName || null,data.resume.fileId || null,data.resume.originalName,data.resume.mimeType,data.resume.size]);
    await insertHistory(connection, "teacher_status_history", "teacher_id", id, data.statusHistory);
    if (data.verificationStatus === "verified") await ensurePortalAccount({ role: "teacher", profileId: id, approvedBy: data.statusHistory?.[0]?.changedBy || "admin" }, connection);
  });
  return findTeacherById(id);
};

export const findStudentById = async (id, { includeDeleted = false, connection = null, forUpdate = false } = {}) => {
  const executor = connection ? async (sql, params) => (await connection.execute(sql, params))[0] : query;
  const rows = await executor(`SELECT * FROM student_registrations WHERE id=? ${includeDeleted ? "" : "AND deleted_at IS NULL"} ${forUpdate ? "FOR UPDATE" : ""}`, [id]);
  return (await hydrateStudents(rows))[0] || null;
};
export const findTeacherById = async (id, { includeDeleted = false, connection = null, forUpdate = false, includePrivateResume = true } = {}) => {
  const executor = connection ? async (sql, params) => (await connection.execute(sql, params))[0] : query;
  const rows = await executor(`SELECT * FROM teacher_registrations WHERE id=? ${includeDeleted ? "" : "AND deleted_at IS NULL"} ${forUpdate ? "FOR UPDATE" : ""}`, [id]);
  return (await hydrateTeachers(rows, { includePrivateResume }))[0] || null;
};

const studentSearch = `(full_name LIKE ? ESCAPE '\\\\' OR guardian_name LIKE ? ESCAPE '\\\\' OR contact_number LIKE ? ESCAPE '\\\\' OR email LIKE ? ESCAPE '\\\\' OR school_name LIKE ? ESCAPE '\\\\' OR class_grade LIKE ? ESCAPE '\\\\' OR locality LIKE ? ESCAPE '\\\\')`;
const teacherSearch = `(full_name LIKE ? ESCAPE '\\\\' OR mobile_number LIKE ? ESCAPE '\\\\' OR email LIKE ? ESCAPE '\\\\' OR highest_qualification LIKE ? ESCAPE '\\\\' OR EXISTS (SELECT 1 FROM teacher_subjects ts WHERE ts.teacher_id=teacher_registrations.id AND ts.subject_name LIKE ? ESCAPE '\\\\') OR EXISTS (SELECT 1 FROM teacher_preferred_locations tl WHERE tl.teacher_id=teacher_registrations.id AND tl.location LIKE ? ESCAPE '\\\\'))`;
const like = (value) => `%${value.replace(/[\\%_]/g, "\\$&")}%`;

export const listStudentRecords = async ({ page, limit, sortBy, sortOrder, search, status, studentId, archived = false }) => {
  const conditions = [archived ? "deleted_at IS NOT NULL" : "deleted_at IS NULL"]; const parameters = [];
  if (studentId) { conditions.push("id=?"); parameters.push(studentId); }
  if (status) { conditions.push("status=?"); parameters.push(status); }
  if (search) { conditions.push(`(${studentSearch} OR EXISTS (SELECT 1 FROM portal_accounts pa WHERE pa.student_id=student_registrations.id AND LOWER(pa.login_id) LIKE LOWER(?)))`); parameters.push(...Array(8).fill(like(search.trim()))); }
  const where = `WHERE ${conditions.join(" AND ")}`; const direction = sortOrder === "asc" ? "ASC" : "DESC";
  const columns = { createdAt: "created_at", fullName: "full_name", classGrade: "class_grade", status: "status" };
  const [rows, counts] = await Promise.all([
    query(`SELECT * FROM student_registrations ${where} ORDER BY ${columns[sortBy] || "created_at"} ${direction} LIMIT ? OFFSET ?`, [...parameters, limit, (page - 1) * limit]),
    query(`SELECT COUNT(*) AS count FROM student_registrations ${where}`, parameters),
  ]);
  return { items: await hydrateStudents(rows, { includeHistory: false }), total: Number(counts[0].count) };
};

export const listTeacherRecords = async ({ page, limit, sortBy, sortOrder, search, verificationStatus, availabilityStatus, teacherId, archived = false }) => {
  const conditions = [archived ? "deleted_at IS NOT NULL" : "deleted_at IS NULL"]; const parameters = [];
  if (teacherId) { conditions.push("id=?"); parameters.push(teacherId); }
  if (verificationStatus) { conditions.push("verification_status=?"); parameters.push(verificationStatus); }
  if (availabilityStatus) { conditions.push("availability_status=?"); parameters.push(availabilityStatus); }
  if (search) { conditions.push(`(${teacherSearch} OR EXISTS (SELECT 1 FROM portal_accounts pa WHERE pa.teacher_id=teacher_registrations.id AND LOWER(pa.login_id) LIKE LOWER(?)))`); parameters.push(...Array(7).fill(like(search.trim()))); }
  const where = `WHERE ${conditions.join(" AND ")}`; const direction = sortOrder === "asc" ? "ASC" : "DESC";
  const columns = { createdAt: "created_at", fullName: "full_name", teachingExperience: "teaching_experience", verificationStatus: "verification_status", availabilityStatus: "availability_status" };
  const [rows, counts] = await Promise.all([
    query(`SELECT * FROM teacher_registrations ${where} ORDER BY ${columns[sortBy] || "created_at"} ${direction} LIMIT ? OFFSET ?`, [...parameters, limit, (page - 1) * limit]),
    query(`SELECT COUNT(*) AS count FROM teacher_registrations ${where}`, parameters),
  ]);
  return { items: await hydrateTeachers(rows, { includeHistory: false, includePrivateResume: false }), total: Number(counts[0].count) };
};

export const listAssignableTeacherRecords = async () => hydrateTeachers(await query(`SELECT * FROM teacher_registrations WHERE deleted_at IS NULL AND verification_status='verified' AND availability_status IN ('available','partially_available') ORDER BY full_name LIMIT 200`), { includeHistory: false, includePrivateResume: false });

const replaceStudentSubjects = async (connection, id, subjects) => {
  await connection.execute("DELETE FROM student_registration_subjects WHERE student_id=?", [id]);
  await insertOrdered(connection, "student_registration_subjects", "student_id", id, "subject_name", subjects);
};
const replaceTeacherLists = async (connection, id, data) => {
  for (const table of ["teacher_subjects", "teacher_classes", "teacher_preferred_locations", "teacher_teaching_modes"]) await connection.execute(`DELETE FROM ${table} WHERE teacher_id=?`, [id]);
  await insertOrdered(connection, "teacher_subjects", "teacher_id", id, "subject_name", data.subjects);
  await insertOrdered(connection, "teacher_classes", "teacher_id", id, "class_name", data.classesHandled);
  await insertOrdered(connection, "teacher_preferred_locations", "teacher_id", id, "location", data.preferredLocations);
  await insertOrdered(connection, "teacher_teaching_modes", "teacher_id", id, "teaching_mode", data.teachingModes);
};

export const updateStudentProfileRecord = async (id, data) => {
  const updated = await withTransaction(async (connection) => {
    const [result] = await connection.execute(`UPDATE student_registrations SET full_name=?,guardian_name=?,contact_number=?,email=?,school_name=?,education_board=?,class_grade=?,subject_selection=?,tuition_mode=?,preferred_batch_time=?,address_line=?,locality=?,city=?,state=?,pincode=?,status=?,lead_source=?,next_follow_up_at=?,internal_notes=? WHERE id=? AND deleted_at IS NULL`,
      [data.fullName,data.guardianName,data.contactNumber,data.email,data.schoolName,data.educationBoard,data.classGrade,data.subjectSelection,data.tuitionMode,data.preferredBatchTime,data.addressLine,data.locality,data.city,data.state,data.pincode,data.status,data.leadSource,data.nextFollowUpAt,data.internalNotes || null,id]);
    if (!result.affectedRows) return false;
    await replaceStudentSubjects(connection, id, data.subjects);
    return true;
  });
  return updated ? findStudentById(id) : null;
};

export const updateTeacherProfileRecord = async (id, data, { resume, history = [] } = {}) => {
  const updated = await withTransaction(async (connection) => {
    await assertTeacherEmailAvailable(connection, data.email, id);
    const [result] = await connection.execute(`UPDATE teacher_registrations SET full_name=?,mobile_number=?,email=?,gender=?,highest_qualification=?,teaching_experience=?,specific_topics=?,current_address=?,address_locality=?,address_city=?,address_state=?,address_pincode=?,expected_fee=?,expected_fee_cycle=?,fee_negotiable=?,mobile_verified=?,verification_status=?,availability_status=?,lead_source=?,internal_notes=? WHERE id=? AND deleted_at IS NULL`,
      [data.fullName,data.mobileNumber,data.email,data.gender,data.highestQualification,data.teachingExperience,data.specificTopics || null,data.currentAddress,data.addressLocality,data.addressCity,data.addressState,data.addressPincode,data.expectedFee ?? null,data.expectedFeeCycle || "monthly",data.feeNegotiable,data.mobileVerified,data.verificationStatus,data.availabilityStatus,data.leadSource,data.internalNotes || null,id]);
    if (!result.affectedRows) return false;
    await ensureTeacherSuspensionAllowed(connection, id, data.verificationStatus);
    await replaceTeacherLists(connection, id, data);
    if (resume) await connection.execute(`INSERT INTO teacher_resumes (teacher_id,provider,stored_name,file_id,original_name,mime_type,size) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE provider=VALUES(provider),stored_name=VALUES(stored_name),file_id=VALUES(file_id),original_name=VALUES(original_name),mime_type=VALUES(mime_type),size=VALUES(size)`, [id,resume.provider,resume.storedName || null,resume.fileId || null,resume.originalName,resume.mimeType,resume.size]);
    await insertHistory(connection, "teacher_status_history", "teacher_id", id, history);
    if (data.verificationStatus === "verified") await ensurePortalAccount({ role: "teacher", profileId: id, approvedBy: history[0]?.changedBy || "admin" }, connection);
    return true;
  });
  return updated ? findTeacherById(id) : null;
};

export const addStudentHistory = (connection, id, item) => insertHistory(connection, "student_status_history", "student_id", id, [item]);
export const addTeacherHistory = (connection, id, item) => insertHistory(connection, "teacher_status_history", "teacher_id", id, [item]);

export const dashboardRegistrationData = async ({ today, sevenDaysAgo, now, nextSevenDays }) => {
  const [studentCounts, teacherCounts, recentStudentRows, recentTeacherRows, followUpRows, studentTrend, teacherTrend] = await Promise.all([
    query("SELECT COUNT(*) total, SUM(status='new') new_count, SUM(created_at>=?) today_count FROM student_registrations WHERE deleted_at IS NULL", [today]),
    query("SELECT COUNT(*) total, SUM(verification_status='pending_review') pending_count, SUM(verification_status='verified' AND availability_status IN ('available','partially_available')) available_count FROM teacher_registrations WHERE deleted_at IS NULL"),
    query("SELECT * FROM student_registrations WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 5"),
    query("SELECT * FROM teacher_registrations WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 5"),
    query("SELECT * FROM student_registrations WHERE deleted_at IS NULL AND next_follow_up_at BETWEEN ? AND ? AND status NOT IN ('closed','not_interested') ORDER BY next_follow_up_at LIMIT 5", [now, nextSevenDays]),
    query("SELECT DATE_FORMAT(created_at,'%Y-%m-%d') AS day, COUNT(*) AS count FROM student_registrations WHERE deleted_at IS NULL AND created_at>=? GROUP BY DATE_FORMAT(created_at,'%Y-%m-%d') ORDER BY DATE_FORMAT(created_at,'%Y-%m-%d')", [sevenDaysAgo]),
    query("SELECT DATE_FORMAT(created_at,'%Y-%m-%d') AS day, COUNT(*) AS count FROM teacher_registrations WHERE deleted_at IS NULL AND created_at>=? GROUP BY DATE_FORMAT(created_at,'%Y-%m-%d') ORDER BY DATE_FORMAT(created_at,'%Y-%m-%d')", [sevenDaysAgo]),
   ]);
  return {
    studentCounts: studentCounts[0], teacherCounts: teacherCounts[0],
    recentStudents: await hydrateStudents(recentStudentRows, { includeHistory: false }),
    recentTutors: await hydrateTeachers(recentTeacherRows, { includeHistory: false, includePrivateResume: false }),
    upcomingFollowUps: await hydrateStudents(followUpRows, { includeHistory: false }), studentTrend, teacherTrend,
  };
};

export const updateTeacherAvailabilityRecord = async (teacherId, availabilityStatus, changedBy) => withTransaction(async (connection) => {
  const [rows] = await connection.execute("SELECT verification_status,availability_status FROM teacher_registrations WHERE id=? AND deleted_at IS NULL FOR UPDATE", [teacherId]);
  const teacher = rows[0];
  if (!teacher) { const error = new Error("Tutor profile not found."); error.status = 404; throw error; }
  if (teacher.verification_status !== "verified" || teacher.availability_status === "inactive") {
    const error = new Error("Contact your administrator to restore your profile before changing availability."); error.status = 409; throw error;
  }
  if (teacher.availability_status !== availabilityStatus) {
    await connection.execute("UPDATE teacher_registrations SET availability_status=? WHERE id=?", [availabilityStatus, teacherId]);
    await addTeacherHistory(connection, teacherId, {
      from: `availability:${teacher.availability_status}`, to: `availability:${availabilityStatus}`,
      note: "Availability updated by teacher from portal", changedBy,
    });
  }
  return availabilityStatus;
});
