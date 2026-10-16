import "dotenv/config";
import { env } from "../config/env.js";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { connectDB, disconnectDB, query } from "../config/db.js";
import { newId } from "../utils/database.js";
import { createTeacherRegistrationRecord, createStudentRegistrationRecord, findTeacherById, updateTeacherProfileRecord, listTeacherRecords, listStudentRecords } from "../models/registration.model.js";
import { listTeachers, listStudents } from "../controllers/registration.controller.js";
import { assignTutor, updateStudentStatus, reassignTutor, updateTutorStatus } from "../controllers/admin-management.controller.js";
import { createAssignmentRecord, findAssignmentById, listAssignmentsForStudent } from "../models/assignment.model.js";
import { createPortalInvitation, ensurePortalAccount, findPortalAccountForProfile, updatePortalAccess, activatePortalAccount, authenticatePortalAccount, findActivePortalSession } from "../models/portal-account.model.js";
import { changeTeacherAvailability } from "../services/teacher-availability.service.js";
import { requirePortalRole } from "../middleware/portal-auth.middleware.js";

// Explicit opt-in command; fixtures are isolated and removed even when assertions fail.
assert.ok(env.nodeEnv === "test" && /test/i.test(env.dbName || ""), "Integration tests require an isolated test database.");

const teacherIds = [], studentIds = [];
const teacherData = (overrides = {}) => ({
  fullName: "Workflow Test Teacher", mobileNumber: "9876543210", email: `workflow-${newId()}@example.invalid`, gender: "Male",
  highestQualification: "B.Ed", teachingExperience: 3, currentAddress: "Test street", addressLocality: "Test area", addressCity: "Kanpur",
  addressState: "Uttar Pradesh", addressPincode: "208001", expectedFee: 3000, feeNegotiable: false, mobileVerified: false, leadSource: "website", internalNotes: "", contactConsent: false,
  subjects: ["Mathematics"], classesHandled: ["Class 2"], preferredLocations: ["Test area"], teachingModes: ["Offline / At Student's Home"],
  verificationStatus: "verified", availabilityStatus: "available", ...overrides,
});
const teacher = async (overrides) => {
  const data = teacherData(overrides); const record = await createTeacherRegistrationRecord(data); teacherIds.push(record._id); return { record, data };
};
const student = async () => {
  const record = await createStudentRegistrationRecord({ fullName: "Workflow Test Student", guardianName: "Test Guardian", contactNumber: "9876543210",
    email: "workflow-student@example.invalid", schoolName: "Test School", educationBoard: "CBSE", classGrade: "Class 2", subjectSelection: "all",
    subjects: [], tuitionMode: "Home Tuition", addressLine: "Test street", locality: "Test area", city: "Kanpur", state: "Uttar Pradesh", pincode: "208001", preferredBatchTime: "16:00", contactConsent: false });
  studentIds.push(record._id); return record;
};
const assignment = (studentId, tutorId) => createAssignmentRecord({ studentEnquiryId: studentId, tutorId, tuitionMode: "Home Tuition", status: "tutor_assigned", assignedBy: "workflow-test" });
before(async () => { assert.ok(await connectDB(), "A migrated local test database must be configured."); });
after(async () => {
  try {
    for (const id of studentIds) { await query("DELETE FROM assignments WHERE student_enquiry_id=?", [id]); await query("DELETE FROM student_registrations WHERE id=?", [id]); }
    for (const id of teacherIds) await query("DELETE FROM teacher_registrations WHERE id=?", [id]);
  } finally { await disconnectDB(); }
});

test("verified teacher gets a stable ID before activation, with monthly default and no credentials", async () => {
  const { record } = await teacher();
  assert.equal(record.expectedFeeCycle, "monthly");
  const account = await findPortalAccountForProfile("teacher", record._id);
  assert.match(account.loginId, /^TMK-T-[A-Z2-9]{6}$/);
  const [stored] = await query("SELECT * FROM portal_accounts WHERE id=?", [account._id]);
  assert.equal(stored.password_hash, null); assert.equal(stored.activation_token_hash, null); assert.equal(stored.access_status, "pending_setup");
  const invitation = await createPortalInvitation({ role: "teacher", profileId: record._id, approvedBy: "workflow-test" });
  assert.equal(invitation.account.loginId, account.loginId); assert.ok(invitation.token);
  const repeated = await Promise.all(Array.from({ length: 4 }, () => ensurePortalAccount({ role: "teacher", profileId: record._id, approvedBy: "workflow-test" })));
  assert.ok(repeated.every((item) => item.loginId === account.loginId));
});

test("pending teacher has no ID; verification through profile edit reserves one and retains hourly fee", async () => {
  const { record, data } = await teacher({ verificationStatus: "pending_review", expectedFeeCycle: "hourly" });
  assert.equal(await findPortalAccountForProfile("teacher", record._id), undefined);
  await assert.rejects(ensurePortalAccount({ role: "teacher", profileId: record._id, approvedBy: "workflow-test" }), { status: 409 });
  const updated = await updateTeacherProfileRecord(record._id, { ...data, verificationStatus: "verified" });
  assert.equal(updated.expectedFeeCycle, "hourly"); assert.ok(await findPortalAccountForProfile("teacher", record._id));
});

test("teacher availability updates admin profile and history; same status adds no duplicate history", async () => {
  const { record } = await teacher();
  await changeTeacherAvailability(record._id, "temporarily_unavailable", "workflow-test");
  const updated = await findTeacherById(record._id);
  assert.equal(updated.availabilityStatus, "temporarily_unavailable");
  assert.equal(updated.statusHistory.at(-1).changedBy, "workflow-test");
  const count = updated.statusHistory.length;
  await changeTeacherAvailability(record._id, "temporarily_unavailable", "workflow-test");
  assert.equal((await findTeacherById(record._id)).statusHistory.length, count);
  await assert.rejects(changeTeacherAvailability(record._id, "inactive", "workflow-test"), { status: 400 });
  await query("UPDATE teacher_registrations SET availability_status='inactive' WHERE id=?", [record._id]);
  await assert.rejects(changeTeacherAvailability(record._id, "available", "workflow-test"), { status: 409 });
});

test("student role is forbidden from updating teacher availability", () => {
  let status;
  requirePortalRole("teacher")({ portalUser: { role: "student" } }, { status: (value) => { status = value; return { json: () => {} }; } }, () => assert.fail("Student passed teacher authorization"));
  assert.equal(status, 403);
});

test("assignment generates student ID immediately; reassignment and invitation keep the same ID", async () => {
  const learner = await student(); const first = await teacher(); const second = await teacher();
  assert.equal(await findPortalAccountForProfile("student", learner._id), undefined);
  const original = await assignment(learner._id, first.record._id);
  const account = await findPortalAccountForProfile("student", learner._id);
  assert.match(account.loginId, /^TMK-S-[A-Z2-9]{6}$/);
  assert.equal(account.activationExpiresAt, null);
  await query("UPDATE assignments SET active=0,status='reassigned' WHERE id=?", [original._id]);
  await assignment(learner._id, second.record._id);
  assert.equal((await findPortalAccountForProfile("student", learner._id)).loginId, account.loginId);
  assert.equal((await createPortalInvitation({ role: "student", profileId: learner._id, approvedBy: "workflow-test" })).account.loginId, account.loginId);
});

test("failed assignment rolls back the reserved student ID", async () => {
  const learner = await student();
  await assert.rejects(assignment(learner._id, newId()), { code: "ER_NO_REFERENCED_ROW_2" });
  assert.equal(await findPortalAccountForProfile("student", learner._id), undefined);
});

test("reserving an existing ID preserves suspended access and tokens", async () => {
  const { record } = await teacher();
  await query("UPDATE portal_accounts SET access_status='suspended' WHERE teacher_id=?", [record._id]);
  const account = await ensurePortalAccount({ role: "teacher", profileId: record._id, approvedBy: "workflow-test" });
  assert.equal(account.accessStatus, "suspended");
  await assert.rejects(createPortalInvitation({ role: "teacher", profileId: record._id, approvedBy: "workflow-test" }), { status: 409 });
  assert.equal((await findPortalAccountForProfile("teacher", record._id)).accessStatus, "suspended");
});

test("concurrent first-time ID requests reserve exactly one account", async () => {
  const { record } = await teacher({ verificationStatus: "pending_review" });
  await query("UPDATE teacher_registrations SET verification_status='verified' WHERE id=?", [record._id]);
  const accounts = await Promise.all(Array.from({ length: 4 }, () => ensurePortalAccount({ role: "teacher", profileId: record._id, approvedBy: "workflow-test" })));
  assert.equal(new Set(accounts.map((account) => account.loginId)).size, 1);
  const [row] = await query("SELECT COUNT(*) count FROM portal_accounts WHERE teacher_id=?", [record._id]);
  assert.equal(Number(row.count), 1);
});

test("verification rolls back if its ID cannot be reserved", async () => {
  const existing = await teacher();
  const { record, data } = await teacher({ verificationStatus: "pending_review" });
  // Simulate a duplicate from before registration validation was introduced.
  await query("UPDATE teacher_registrations SET email=? WHERE id=?", [existing.record.email, record._id]);
  await assert.rejects(updateTeacherProfileRecord(record._id, { ...data, email: existing.record.email, verificationStatus: "verified" }), { status: 409 });
  assert.equal((await findTeacherById(record._id)).verificationStatus, "pending_review");
  assert.equal(await findPortalAccountForProfile("teacher", record._id), undefined);
});

const invoke = async (controller, body, params = {}, query = {}) => {
  let response;
  const res = { status: () => res, json: (value) => { response = value; return value; } };
  await controller({ body, params, query, user: { username: "workflow-test" } }, res, (error) => { throw error; });
  assert.ok(response?.success, JSON.stringify(response));
  return response;
};

test("assignment saves GST breakdown and preserves manual commission when fees change", async () => {
  const learner = await student(); const tutor = await teacher();
  const result = await invoke(assignTutor, {
    studentId: learner._id, tutorId: tutor.record._id, tuitionMode: "Home Tuition", assignmentStatus: "tuition_started",
    tuitionStartedAt: new Date().toISOString().slice(0, 10), agreedFee: 3500, tutorFee: 2500, tutorCommission: 275,
    gstRate: 18, gstMode: "exclusive", parentTotal: 1, platformMargin: 1,
  });
  assert.equal(result.assignment.parentTotal, 4130); assert.equal(result.assignment.gstAmount, 630);
  assert.equal(result.assignment.tutorCommission, 275); assert.equal(result.assignment.platformMargin, 1000);
  await invoke(updateStudentStatus, { status: "tuition_started", tuitionStartedAt: new Date().toISOString().slice(0, 10), agreedFee: 4000, tutorFee: 2500, tutorCommission: 275, gstRate: 0, gstMode: "exclusive" }, { id: learner._id });
  const updated = await findAssignmentById(result.assignment._id);
  assert.equal(updated.parentTotal, 4000); assert.equal(updated.gstRate, 0); assert.equal(updated.tutorCommission, 275); assert.equal(updated.platformMargin, 1500);
});

test("starting tuition uses 18% by default and reassignment preserves previous financial history", async () => {
  const learner = await student(); const first = await teacher(); const second = await teacher();
  const original = await assignment(learner._id, first.record._id);
  await invoke(updateStudentStatus, { status: "tuition_started", tuitionStartedAt: new Date().toISOString().slice(0, 10), agreedFee: 3500, tutorFee: 2500 }, { id: learner._id });
  assert.equal((await findAssignmentById(original._id)).parentTotal, 4130);
  const replacement = await invoke(reassignTutor, { tutorId: second.record._id, tuitionMode: "Home Tuition", effectiveFrom: new Date().toISOString().slice(0, 10), reason: "Workflow test replacement", agreedFee: 3500, tutorFee: 2500, tutorCommission: 466.10, gstRate: 18, gstMode: "inclusive" }, { id: original._id });
  assert.equal(replacement.assignment.baseFee, 2966.1); assert.equal(replacement.assignment.gstAmount, 533.9);
  assert.equal(replacement.assignment.parentTotal, 3500); assert.equal(replacement.assignment.tutorCommission, 466.1);
  const history = await findAssignmentById(original._id);
  assert.equal(history.parentTotal, 4130); assert.equal(history.gstMode, "exclusive"); assert.equal(history.active, false);
});

test("invalid GST calculation rolls back status and history", async () => {
  const learner = await student(); const tutor = await teacher();
  const original = await assignment(learner._id, tutor.record._id);
  await assert.rejects(invoke(updateStudentStatus, { status: "tuition_started", tuitionStartedAt: new Date().toISOString().slice(0, 10), agreedFee: 3500, tutorFee: 3000, gstRate: 18, gstMode: "inclusive" }, { id: learner._id }), { status: 400 });
  const unchanged = await findAssignmentById(original._id);
  assert.equal(unchanged.status, "tutor_assigned"); assert.equal(unchanged.agreedFee, null); assert.equal(unchanged.history.length, 0);
});

test("teacher availability is shared by the admin list and assigned student's portal", async () => {
  const learner = await student(); const tutor = await teacher();
  await assignment(learner._id, tutor.record._id);
  await changeTeacherAvailability(tutor.record._id, "fully_occupied", "workflow-test");
  const [assigned] = await listAssignmentsForStudent(learner._id);
  assert.equal(assigned.tutorId.availabilityStatus, "fully_occupied");
  const admin = await listTeacherRecords({ page: 1, limit: 25, sortBy: "createdAt", sortOrder: "desc", search: tutor.record.email });
  assert.equal(admin.items.find((item) => item._id === tutor.record._id).availabilityStatus, "fully_occupied");
});

test("teacher table returns all active student IDs and exact student links resolve the matching row", async () => {
  const tutor = await teacher(); const first = await student(); const second = await student();
  await assignment(first._id, tutor.record._id); await assignment(second._id, tutor.record._id);
  const listed = await invoke(listTeachers, {}, {}, { search: tutor.record.email });
  const row = listed.items.find((item) => item._id === tutor.record._id);
  assert.equal(row.assignedStudentCount, 2);
  assert.deepEqual(new Set(row.activeStudents.map((item) => item.studentId)), new Set([first._id, second._id]));
  assert.ok(row.activeStudents.every((item) => item.portalId?.startsWith("TMK-S-")));
  const filtered = await invoke(listStudents, {}, {}, { studentId: second._id });
  assert.equal(filtered.items.length, 1); assert.equal(filtered.items[0]._id, second._id);
  const teacherAccount = await findPortalAccountForProfile("teacher", tutor.record._id);
  assert.equal(filtered.items[0].activeAssignment.tutorId.portalId, teacherAccount.loginId);
  const teacherRow = await invoke(listTeachers, {}, {}, { teacherId: tutor.record._id });
  assert.equal(teacherRow.items.length, 1); assert.equal(teacherRow.items[0]._id, tutor.record._id);

});

test("status and edit-profile suspension remain blocked until every active student is reassigned", async () => {
  const original = await teacher(); const replacement = await teacher();
  const learners = [await student(), await student()]; const assignments = [];
  for (const learner of learners) assignments.push(await assignment(learner._id, original.record._id));
  const suspend = () => invoke(updateTutorStatus, { verificationStatus: "suspended", availabilityStatus: "available", note: "Teacher leaving" }, { id: original.record._id });
  await assert.rejects(suspend(), { status: 409, code: "TEACHER_HAS_ACTIVE_STUDENTS" });
  await assert.rejects(updateTeacherProfileRecord(original.record._id, { ...original.data, fullName: "Should roll back", verificationStatus: "suspended" }), { status: 409, code: "TEACHER_HAS_ACTIVE_STUDENTS" });
  const unchanged = await findTeacherById(original.record._id);
  assert.equal(unchanged.verificationStatus, "verified"); assert.equal(unchanged.fullName, original.record.fullName);
  for (let i = 0; i < assignments.length; i += 1) {
    await invoke(reassignTutor, { tutorId: replacement.record._id, tuitionMode: "Home Tuition", effectiveFrom: new Date().toISOString().slice(0, 10), reason: "Reassign before teacher suspension" }, { id: assignments[i]._id });
    if (i === 0) await assert.rejects(suspend(), { status: 409, code: "TEACHER_HAS_ACTIVE_STUDENTS" });
  }
  await suspend();
  assert.equal((await findTeacherById(original.record._id)).verificationStatus, "suspended");
  for (const learner of learners) {
    const active = (await listAssignmentsForStudent(learner._id)).find((item) => item.active);
    assert.equal(active.tutorId._id, replacement.record._id);
  }
});

test("teacher without active students can be suspended, and portal suspension cannot bypass reassignment", async () => {
  const empty = await teacher();
  await invoke(updateTutorStatus, { verificationStatus: "suspended", availabilityStatus: "available", note: "No teaching commitments" }, { id: empty.record._id });
  assert.equal((await findTeacherById(empty.record._id)).verificationStatus, "suspended");
  const assigned = await teacher(); const learner = await student();
  await assignment(learner._id, assigned.record._id);
  await assert.rejects(updatePortalAccess("teacher", assigned.record._id, "suspended"), { status: 409, code: "TEACHER_HAS_ACTIVE_STUDENTS" });
  assert.equal((await findPortalAccountForProfile("teacher", assigned.record._id)).accessStatus, "pending_setup");
});

test("concurrent assignment and suspension cannot leave students on a suspended teacher", async () => {
  const tutor = await teacher(); const learner = await student();
  const results = await Promise.allSettled([
    invoke(assignTutor, { studentId: learner._id, tutorId: tutor.record._id, tuitionMode: "Home Tuition", assignmentStatus: "tutor_assigned" }),
    invoke(updateTutorStatus, { verificationStatus: "suspended", availabilityStatus: "available", note: "Concurrency test" }, { id: tutor.record._id }),
  ]);
  assert.ok(results.some((result) => result.status === "fulfilled"));
  const profile = await findTeacherById(tutor.record._id);
  const active = (await listAssignmentsForStudent(learner._id)).filter((item) => item.active);
  assert.ok(profile.verificationStatus !== "suspended" || active.length === 0);
});


test("admin record search matches full and partial public student and teacher IDs", async () => {
  const { record: tutor } = await teacher();
  const learner = await student();
  await assignment(learner._id, tutor._id);
  const teacherAccount = await findPortalAccountForProfile("teacher", tutor._id);
  const studentAccount = await findPortalAccountForProfile("student", learner._id);
  for (const [list, account, expected] of [[listTeacherRecords, teacherAccount, tutor._id], [listStudentRecords, studentAccount, learner._id]]) {
    for (const search of [account.loginId, account.loginId.slice(-6).toLowerCase(), ` ${account.loginId} `]) {
      const result = await list({ page: 1, limit: 25, sortBy: "createdAt", sortOrder: "desc", search });
      assert.ok(result.items.some((row) => row._id === expected));
      assert.ok(result.total >= 1);
    }
  }
});

test("archive/restore preserves teacher identity, blocks duplicate emails and revokes portal tokens", async () => {
  const { deleteTutorProfile, restoreTutorProfile } = await import("../controllers/admin-management.controller.js");
  const { record, data } = await teacher();
  const account = await findPortalAccountForProfile("teacher", record._id);
  await createPortalInvitation({ role: "teacher", profileId: record._id, approvedBy: "workflow-test" });
  const [before] = await query("SELECT token_version FROM portal_accounts WHERE id=?", [account._id]);
  const invoke = async (controller) => {
    let result;
    await controller({ params: { id: record._id }, user: { username: "workflow-test" } }, { json: (body) => { result = body; }, status: () => assert.fail("Unexpected failure response") }, (error) => { throw error; });
    assert.equal(result.success, true);
  };
  await invoke(deleteTutorProfile);
  assert.equal(await findTeacherById(record._id), null);
  const archived = await listTeacherRecords({ page: 1, limit: 25, sortBy: "createdAt", archived: true, teacherId: record._id });
  assert.equal(archived.total, 1);
  const [revoked] = await query("SELECT * FROM portal_accounts WHERE id=?", [account._id]);
  assert.equal(revoked.access_status, "revoked");
  assert.equal(revoked.activation_token_hash, null);
  assert.ok(revoked.token_version > before.token_version);
  await assert.rejects(createTeacherRegistrationRecord(data), /archived teacher uses this email/);
  await invoke(restoreTutorProfile);
  assert.equal((await findTeacherById(record._id)).availabilityStatus, "temporarily_unavailable");
  assert.equal((await findPortalAccountForProfile("teacher", record._id)).loginId, account.loginId);
  await assert.rejects(createTeacherRegistrationRecord(data), /already belongs to a current teacher/);
  await invoke(deleteTutorProfile);
  const { permanentlyDeleteProfile } = await import("../services/profile-deletion.service.js");
  await permanentlyDeleteProfile("teacher", record._id, "DELETE");
  assert.equal(await findPortalAccountForProfile("teacher", record._id), undefined);
  assert.equal(await findTeacherById(record._id, { includeDeleted: true }), null);
  const replacement = await teacher(data);
  assert.notEqual(replacement.record._id, record._id);
  assert.ok(await findPortalAccountForProfile("teacher", replacement.record._id));
});

test("student restore starts a new enquiry without reviving cancelled assignments", async () => {
  const { deleteStudentProfile, restoreStudentProfile } = await import("../controllers/admin-management.controller.js");
  const learner = await student(); const tutor = await teacher();
  const linked = await assignment(learner._id, tutor.record._id);
  for (const controller of [deleteStudentProfile, restoreStudentProfile]) {
    await controller({ params: { id: learner._id }, user: { username: "workflow-test" } }, { json: (body) => assert.equal(body.success, true), status: () => assert.fail("Unexpected failure response") }, (error) => { throw error; });
  }
  const { findStudentById } = await import("../models/registration.model.js");
  assert.equal((await findStudentById(learner._id)).status, "new");
  const stored = await findAssignmentById(linked._id);
  assert.equal(stored.active, false); assert.equal(stored.status, "cancelled");
  assert.equal((await findPortalAccountForProfile("student", learner._id)).accessStatus, "revoked");
});

test("active students block review reset and portal revocation with complete rollback", async () => {
  const tutor = await teacher(); const learner = await student();
  await assignment(learner._id, tutor.record._id);
  for (const verificationStatus of ["pending_review"]) {
    await assert.rejects(invoke(updateTutorStatus, { verificationStatus, availabilityStatus: "available", note: "Change verification" }, { id: tutor.record._id }), { status: 409, code: "TEACHER_HAS_ACTIVE_STUDENTS" });
    await assert.rejects(updateTeacherProfileRecord(tutor.record._id, { ...tutor.data, fullName: "Must roll back", verificationStatus }), { status: 409, code: "TEACHER_HAS_ACTIVE_STUDENTS" });
    const unchanged = await findTeacherById(tutor.record._id);
    assert.equal(unchanged.verificationStatus, "verified");
    assert.equal(unchanged.fullName, tutor.record.fullName);
  }
  await assert.rejects(updatePortalAccess("teacher", tutor.record._id, "revoked"), { status: 409, code: "TEACHER_HAS_ACTIVE_STUDENTS" });
  assert.equal((await findPortalAccountForProfile("teacher", tutor.record._id)).accessStatus, "pending_setup");
  assert.equal((await listAssignmentsForStudent(learner._id)).filter((item) => item.active).length, 1);
});

test("concurrent review reset and assignment cannot leave active students on an unreviewed teacher", async () => {
  const tutor = await teacher(); const learner = await student();
  const outcomes = await Promise.allSettled([
    invoke(assignTutor, { studentId: learner._id, tutorId: tutor.record._id, tuitionMode: "Home Tuition", assignmentStatus: "tutor_assigned" }),
    invoke(updateTutorStatus, { verificationStatus: "pending_review", availabilityStatus: "available", note: "Concurrent review decision" }, { id: tutor.record._id }),
  ]);
  assert.ok(outcomes.some((item) => item.status === "fulfilled"));
  const profile = await findTeacherById(tutor.record._id);
  const active = (await listAssignmentsForStudent(learner._id)).filter((item) => item.active);
  assert.ok(profile.verificationStatus === "verified" || active.length === 0);
});

test("rejected teachers retain existing login and tuition; suspension needs reassignment and then blocks login", async () => {
  const tutor = await teacher(); const learner = await student();
  const replacement = await teacher();
  const linked = await assignment(learner._id, tutor.record._id);
  const invitation = await createPortalInvitation({ role: "teacher", profileId: tutor.record._id, approvedBy: "workflow-test" });
  const password = "WorkflowPassword123";
  await activatePortalAccount(invitation.token, password);
  const before = await authenticatePortalAccount(invitation.account.loginId, password, "teacher");
  assert.ok(before && !before.denied);
  await invoke(updateTutorStatus, { verificationStatus: "rejected", availabilityStatus: "available", note: "Application rejected; existing access retained" }, { id: tutor.record._id });
  const rejected = await authenticatePortalAccount(invitation.account.loginId, password, "teacher");
  assert.ok(rejected && !rejected.denied);
  assert.ok(await findActivePortalSession(before.id, before.tokenVersion));
  assert.equal((await findAssignmentById(linked._id)).active, true);
  assert.equal((await findTeacherById(tutor.record._id)).verificationStatus, "rejected");
  await assert.rejects(invoke(updateTutorStatus, { verificationStatus: "suspended", availabilityStatus: "available", note: "Suspend teacher" }, { id: tutor.record._id }), { status: 409, code: "TEACHER_HAS_ACTIVE_STUDENTS" });
  await invoke(reassignTutor, { tutorId: replacement.record._id, tuitionMode: "Home Tuition", effectiveFrom: new Date().toISOString().slice(0, 10), reason: "Reassign before suspension" }, { id: linked._id });
  await invoke(updateTutorStatus, { verificationStatus: "suspended", availabilityStatus: "available", note: "No active students remain" }, { id: tutor.record._id });
  assert.equal((await authenticatePortalAccount(invitation.account.loginId, password, "teacher")).denied, true);
  assert.equal(await findActivePortalSession(before.id, before.tokenVersion), null);
});
