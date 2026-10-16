import { sendRegistrationConfirmation } from "../services/email.service.js";
import fs from "node:fs/promises";
import path from "node:path";
import {
  LEAD_SOURCES,
  STUDENT_STATUSES,
  TUTOR_AVAILABILITY_STATUSES,
  TUTOR_VERIFICATION_STATUSES,
  createStudentRegistrationRecord,
  createTeacherRegistrationRecord,
  findTeacherById,
  listStudentRecords,
  listTeacherRecords,
} from "../models/registration.model.js";
import { resumeDirectory } from "../middleware/upload.middleware.js";
import { activeStudentsForTutors, activeAssignmentsForStudents } from "../models/assignment.model.js";
import { findActiveSubjectNames } from "../models/subject.model.js";
import { findActiveClassNames } from "../models/academic-class.model.js";
import { createAdminNotification } from "../services/notification.service.js";
import { deleteStoredFile, getDriveFile, storeUploadedFile } from "../services/google-drive.service.js";
import { isDatabaseReady } from "../config/db.js";
import { isValidId } from "../utils/database.js";
import { listPortalAccountsForProfiles } from "../models/portal-account.model.js";

const phonePattern = /^[6-9]\d{9}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const pincodePattern = /^\d{6}$/;
const educationBoards = ["CBSE", "ICSE", "State Board", "Other"];
const subjectSelections = ["all", "specific"];
const tuitionModes = ["Home Tuition"];
const genders = ["Male", "Female", "Other"];
const tutorTeachingModes = ["Offline / At Student's Home"];
const clean = (value) => String(value ?? "").trim();
const list = (value) => (Array.isArray(value) ? value : value ? [value] : []).map(clean).filter(Boolean);
const inactiveSubjectNames = async (subjects) => {
  const requested = [...new Set(subjects.map((subject) => subject.toLocaleLowerCase("en-IN")))];
  if (!requested.length) return [];
  const available = new Set(await findActiveSubjectNames(requested));
  return subjects.filter((subject) => !available.has(subject.toLocaleLowerCase("en-IN")));
};
const inactiveClassNames = async (classes) => {
  const requested = [...new Set(classes.map((item) => item.toLocaleLowerCase("en-IN")))];
  if (!requested.length) return [];
  const available = new Set(await findActiveClassNames(requested));
  return classes.filter((item) => !available.has(item.toLocaleLowerCase("en-IN")));
};

const hasValidResumeSignature = async (file) => {
  if (!file) return false;
  if (file.buffer) {
    const header = file.buffer.subarray(0, 5);
    const extension = path.extname(file.originalname).toLowerCase();
    if (extension === ".pdf") return header.toString() === "%PDF-";
    return extension === ".docx" && header[0] === 0x50 && header[1] === 0x4b;
  }
  const handle = await fs.open(file.path, "r");
  try {
    const header = Buffer.alloc(5);
    await handle.read(header, 0, header.length, 0);
    const extension = path.extname(file.originalname).toLowerCase();
    if (extension === ".pdf") return header.subarray(0, 5).toString() === "%PDF-";
    if (extension === ".docx") return header[0] === 0x50 && header[1] === 0x4b;
    return false;
  } finally {
    await handle.close();
  }
};

const ensureDatabase = (res) => {
  if (!isDatabaseReady()) {
    res.status(503).json({ success: false, message: "Registration service is temporarily unavailable." });
    return false;
  }
  return true;
};

export const commonValidation = ({ name, phone, email }) => {
  if (name.length < 2 || name.length > 100) return "Please enter a valid full name.";
  if (!phonePattern.test(phone)) return "Please enter a valid 10-digit Indian mobile number.";
  if (!emailPattern.test(email) || email.length > 254) return "Please enter a valid email address.";
  return null;
};

const studentLengthError = (data) => (
  data.guardianName.length > 100 || data.schoolName.length > 160 || data.classGrade.length > 80
  || data.addressLine.length > 250 || data.locality.length > 100 || data.city.length > 100
  || data.state.length > 100 || data.preferredBatchTime.length > 100
  || data.requestedTutorName.length > 100 || (data.internalNotes || "").length > 2000
  || data.subjects.some((subject) => subject.length > 60)
);

const teacherLengthError = (data) => (
  data.highestQualification.length > 120 || data.specificTopics.length > 500
  || data.currentAddress.length > 500 || data.addressLocality.length > 100
  || data.addressCity.length > 100 || data.addressState.length > 100
  || (data.internalNotes || "").length > 2000
  || data.subjects.some((subject) => subject.length > 60)
  || data.classesHandled.some((item) => item.length > 80)
  || data.preferredLocations.some((item) => item.length > 100)
  || data.teachingModes.some((item) => item.length > 80)
);

export const createStudentRegistration = async (req, res, next) => {
  if (!ensureDatabase(res)) return;

  const data = {
    fullName: clean(req.body.fullName),
    guardianName: clean(req.body.guardianName),
    contactNumber: clean(req.body.contactNumber),
    email: clean(req.body.email).toLowerCase(),
    schoolName: clean(req.body.schoolName),
    educationBoard: clean(req.body.educationBoard),
    classGrade: clean(req.body.classGrade),
    subjectSelection: clean(req.body.subjectSelection),
    subjects: list(req.body.subjects),
    tuitionMode: clean(req.body.tuitionMode),
    addressLine: clean(req.body.addressLine),
    locality: clean(req.body.locality),
    city: clean(req.body.city),
    state: clean(req.body.state),
    pincode: clean(req.body.pincode),
    preferredBatchTime: clean(req.body.preferredBatchTime),
    requestedTutorId: clean(req.body.requestedTutorId) || null,
    requestedTutorName: clean(req.body.requestedTutorName),
    contactConsent: req.body.contactConsent === true || String(req.body.contactConsent) === "true",
  };

  const isAdminEntry = req.adminSubmission === true && req.user?.role === "admin";
  if (!isAdminEntry && !data.contactConsent) return res.status(400).json({ success: false, message: "Please agree to be contacted about your registration." });
  data.consentRecordedAt = data.contactConsent ? new Date() : null;
  if (isAdminEntry) {
    data.status = clean(req.body.status) || "new";
    data.leadSource = clean(req.body.leadSource) || "phone";
    data.internalNotes = clean(req.body.internalNotes);
    data.nextFollowUpAt = req.body.nextFollowUpAt || null;
    data.createdBy = "admin";
    data.statusHistory = [{ from: null, to: data.status, note: "Enquiry created by admin", changedBy: req.user.username }];
  } else {
    data.leadSource = "website";
    data.statusHistory = [{ from: null, to: "new", note: "Enquiry submitted from website", changedBy: "public" }];
  }

  const commonError = commonValidation({ name: data.fullName, phone: data.contactNumber, email: data.email });
  if (commonError) return res.status(400).json({ success: false, message: commonError });
  if (!data.guardianName || !data.schoolName || !data.educationBoard || !data.classGrade || !data.tuitionMode || !data.addressLine || !data.locality || !data.city || !data.state || !data.preferredBatchTime) {
    return res.status(400).json({ success: false, message: "Please complete all required fields." });
  }
  if (studentLengthError(data)) return res.status(400).json({ success: false, message: "Please keep the registration details within their allowed lengths." });
  if (!pincodePattern.test(data.pincode)) return res.status(400).json({ success: false, message: "Please enter a valid 6-digit pincode." });
  if (data.requestedTutorId && !isValidId(data.requestedTutorId)) return res.status(400).json({ success: false, message: "The requested tutor is invalid." });
  if (!educationBoards.includes(data.educationBoard)) return res.status(400).json({ success: false, message: "Please select a valid education board." });
  if (!subjectSelections.includes(data.subjectSelection)) return res.status(400).json({ success: false, message: "Please select a valid subject requirement." });
  if (!tuitionModes.includes(data.tuitionMode)) return res.status(400).json({ success: false, message: "Please select a valid tuition mode." });
  if (isAdminEntry && !STUDENT_STATUSES.includes(data.status)) return res.status(400).json({ success: false, message: "Please select a valid enquiry status." });
  if (isAdminEntry && !LEAD_SOURCES.includes(data.leadSource)) return res.status(400).json({ success: false, message: "Please select a valid lead source." });
  if (data.nextFollowUpAt && Number.isNaN(new Date(data.nextFollowUpAt).getTime())) return res.status(400).json({ success: false, message: "Please enter a valid follow-up date and time." });
  if (data.subjectSelection === "specific" && data.subjects.length === 0) {
    return res.status(400).json({ success: false, message: "Select at least one subject." });
  }
  if (data.subjectSelection === "all") data.subjects = [];

  try {
    const unavailable = await inactiveSubjectNames(data.subjects);
    if (unavailable.length) return res.status(400).json({ success: false, message: `These subjects are no longer available: ${unavailable.join(", ")}.` });
    const unavailableClasses = await inactiveClassNames([data.classGrade]);
    if (unavailableClasses.length) return res.status(400).json({ success: false, message: `This class is no longer available: ${data.classGrade}.` });
    const registration = await createStudentRegistrationRecord(data);
    const emailDelivery = !isAdminEntry ? await sendRegistrationConfirmation("student", registration) : null;
    await createAdminNotification({
      type: "student_registration",
      title: "New student enquiry",
      message: `${registration.fullName} requested ${registration.subjectSelection === "all" ? "all subjects" : registration.subjects.join(", ")} tuition for ${registration.classGrade}.`,
      link: "/admin/students",
      entityId: registration._id,
    });
    return res.status(201).json({ success: true, id: registration._id, emailDelivery, message: isAdminEntry ? "Student enquiry added successfully." : "Your tuition request has been submitted. Our team will contact you shortly." });
  } catch (error) {
    return next(error);
  }
};

export const createTeacherRegistration = async (req, res, next) => {
  let storedResume;
  const removeUploadedFile = async () => {
    if (req.file?.path) await fs.unlink(req.file.path).catch(() => {});
  };

  if (!isDatabaseReady()) {
    await removeUploadedFile();
    return res.status(503).json({ success: false, message: "Registration service is temporarily unavailable." });
  }

  const data = {
    fullName: clean(req.body.fullName),
    mobileNumber: clean(req.body.mobileNumber),
    email: clean(req.body.email).toLowerCase(),
    gender: clean(req.body.gender),
    highestQualification: clean(req.body.highestQualification),
    teachingExperience: Number(req.body.teachingExperience),
    subjects: list(req.body.subjects),
    specificTopics: clean(req.body.specificTopics),
    classesHandled: list(req.body.classesHandled),
    currentAddress: clean(req.body.currentAddress),
    addressLocality: clean(req.body.addressLocality),
    addressCity: clean(req.body.addressCity),
    addressState: clean(req.body.addressState),
    addressPincode: clean(req.body.addressPincode),
    preferredLocations: list(req.body.preferredLocations),
    teachingModes: list(req.body.teachingModes),
    expectedFee: req.body.expectedFee === "" || req.body.expectedFee == null ? undefined : Number(req.body.expectedFee),
    expectedFeeCycle: clean(req.body.expectedFeeCycle) || "monthly",
    feeNegotiable: String(req.body.feeNegotiable) === "true",
    contactConsent: req.body.contactConsent === true || String(req.body.contactConsent) === "true",
  };

  const isAdminEntry = req.adminSubmission === true && req.user?.role === "admin";
  if (!isAdminEntry && !data.contactConsent) {
    await removeUploadedFile();
    return res.status(400).json({ success: false, message: "Please agree to be contacted about your registration." });
  }
  data.consentRecordedAt = data.contactConsent ? new Date() : null;
  if (isAdminEntry) {
    data.verificationStatus = clean(req.body.verificationStatus) || "pending_review";
    data.availabilityStatus = clean(req.body.availabilityStatus) || "available";
    data.leadSource = clean(req.body.leadSource) || "phone";
    data.internalNotes = clean(req.body.internalNotes);
    data.mobileVerified = String(req.body.mobileVerified) === "true";
    data.createdBy = "admin";
    data.statusHistory = [{ from: null, to: `verification:${data.verificationStatus}`, note: "Tutor profile created by admin", changedBy: req.user.username }];
  } else {
    data.leadSource = "website";
    data.statusHistory = [{ from: null, to: "verification:pending_review", note: "Tutor profile submitted from website", changedBy: "public" }];
  }

  const validResume = await hasValidResumeSignature(req.file).catch(() => false);

  const commonError = commonValidation({ name: data.fullName, phone: data.mobileNumber, email: data.email });
  const invalid = commonError ||
    (!genders.includes(data.gender) || !data.highestQualification || !data.currentAddress || !data.addressLocality || !data.addressCity || !data.addressState ? "Please complete all required fields." : null) ||
    (teacherLengthError(data) ? "Please keep the registration details within their allowed lengths." : null) ||
    (!Number.isFinite(data.teachingExperience) || data.teachingExperience < 0 || data.teachingExperience > 70 ? "Teaching experience must be a valid number." : null) ||
    (!pincodePattern.test(data.addressPincode) ? "Please enter a valid 6-digit pincode." : null) ||
    (data.subjects.length === 0 ? "Select at least one subject." : null) ||
    (data.subjects.length > 20 ? "Select no more than 20 subjects." : null) ||
    (data.classesHandled.length === 0 ? "Select at least one class group." : null) ||
    (data.classesHandled.length > 20 ? "Select no more than 20 class groups." : null) ||
    (data.preferredLocations.length === 0 ? "Add at least one preferred teaching location." : null) ||
    (data.preferredLocations.length > 20 ? "Add no more than 20 preferred teaching locations." : null) ||
    (data.teachingModes.length === 0 ? "Select at least one teaching mode." : null) ||
    (data.teachingModes.some((mode) => !tutorTeachingModes.includes(mode)) ? "Please select valid teaching modes." : null) ||
    (data.expectedFee !== undefined && (!Number.isFinite(data.expectedFee) || data.expectedFee < 0 || data.expectedFee > 1000000) ? "Expected fee must be a valid amount." : null) ||
    (!["monthly", "hourly"].includes(data.expectedFeeCycle) ? "Please select a valid expected fee cycle." : null) ||
    (!isAdminEntry && !req.file ? "Please upload your resume in PDF or DOCX format." : null) ||
    (req.file && !validResume ? "The uploaded file content is not a valid PDF or DOCX resume." : null) ||
    (isAdminEntry && !TUTOR_VERIFICATION_STATUSES.includes(data.verificationStatus) ? "Please select a valid verification status." : null) ||
    (isAdminEntry && !TUTOR_AVAILABILITY_STATUSES.includes(data.availabilityStatus) ? "Please select a valid availability status." : null) ||
    (isAdminEntry && !LEAD_SOURCES.includes(data.leadSource) ? "Please select a valid lead source." : null);

  if (invalid) {
    await removeUploadedFile();
    return res.status(400).json({ success: false, message: invalid });
  }

  try {
    const unavailable = await inactiveSubjectNames(data.subjects);
    if (unavailable.length) {
      await removeUploadedFile();
      return res.status(400).json({ success: false, message: `These subjects are no longer available: ${unavailable.join(", ")}.` });
    }
    const unavailableClasses = await inactiveClassNames(data.classesHandled);
    if (unavailableClasses.length) {
      await removeUploadedFile();
      return res.status(400).json({ success: false, message: `These classes are no longer available: ${unavailableClasses.join(", ")}.` });
    }
    if (req.file) storedResume = await storeUploadedFile(req.file, "teacher-cv");
    const resume = req.file ? {
        provider: storedResume.provider,
        storedName: storedResume.storedName,
        fileId: storedResume.fileId,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
      } : undefined;
    const registration = await createTeacherRegistrationRecord({ ...data, resume });
    const emailDelivery = !isAdminEntry ? await sendRegistrationConfirmation("teacher", registration) : null;
    await createAdminNotification({
      type: "tutor_registration",
      title: "New tutor registration",
      message: `${registration.fullName} registered to teach ${registration.subjects.join(", ")}.`,
      link: "/admin/teachers",
      entityId: registration._id,
    });
    return res.status(201).json({ success: true, id: registration._id, emailDelivery, message: isAdminEntry ? "Tutor profile added successfully." : "Your tutor profile has been submitted for review." });
  } catch (error) {
    if (storedResume) await deleteStoredFile({ ...storedResume, category: "teacher-cv" });
    await removeUploadedFile();
    return next(error);
  }
};

const getPagination = (req) => ({
  page: Math.max(1, Number(req.query.page) || 1),
  limit: Math.min(100, Math.max(1, Number(req.query.limit) || 25)),
});

const getListOptions = (req, allowedSortFields) => {
  const { page, limit } = getPagination(req);
  const requestedSort = clean(req.query.sortBy);
  const sortBy = allowedSortFields.includes(requestedSort) ? requestedSort : "createdAt";
  const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;
  const search = clean(req.query.search).slice(0, 80);
  return { page, limit, sortBy, sortOrder: sortOrder === 1 ? "asc" : "desc", search };
};

export const listStudents = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const { page, limit, sortBy, sortOrder, search } = getListOptions(req, ["createdAt", "fullName", "classGrade", "status"]);
    const requestedStatus = clean(req.query.status);
    const studentId = clean(req.query.studentId);
    if (studentId && !isValidId(studentId)) return res.status(400).json({ success: false, message: "Invalid student ID." });
    const { items, total } = await listStudentRecords({ page, limit, sortBy, sortOrder, search, studentId, archived: req.query.archived === "true", status: STUDENT_STATUSES.includes(requestedStatus) ? requestedStatus : null });
    const profileIds = items.map((item) => item._id);
    const [assignments, portalAccounts] = await Promise.all([
      activeAssignmentsForStudents(profileIds),
      listPortalAccountsForProfiles("student", profileIds),
    ]);
    const assignmentByStudent = new Map(assignments.map((assignment) => [String(assignment.studentEnquiryId), assignment]));
    const portalIdByStudent = new Map(portalAccounts.map((account) => [String(account.studentId), account.loginId]));
    const enrichedItems = items.map((item) => ({ ...item, portalId: portalIdByStudent.get(String(item._id)) || null, activeAssignment: assignmentByStudent.get(String(item._id)) || null }));
    return res.json({ success: true, items: enrichedItems, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return next(error); }
};

export const listTeachers = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const { page, limit, sortBy, sortOrder, search } = getListOptions(req, ["createdAt", "fullName", "teachingExperience", "verificationStatus", "availabilityStatus"]);
    const teacherId = clean(req.query.teacherId);
    if (teacherId && !isValidId(teacherId)) return res.status(400).json({ success: false, message: "Invalid teacher ID." });
    const requestedVerification = clean(req.query.verificationStatus);
    const requestedAvailability = clean(req.query.availabilityStatus);
    const { items, total } = await listTeacherRecords({ page, limit, sortBy, sortOrder, search, teacherId, archived: req.query.archived === "true", verificationStatus: TUTOR_VERIFICATION_STATUSES.includes(requestedVerification) ? requestedVerification : null, availabilityStatus: TUTOR_AVAILABILITY_STATUSES.includes(requestedAvailability) ? requestedAvailability : null });
    const profileIds = items.map((item) => item._id);
    const [students, portalAccounts] = await Promise.all([
      activeStudentsForTutors(profileIds),
      listPortalAccountsForProfiles("teacher", profileIds),
    ]);
    const studentsByTutor = new Map();
    for (const student of students) {
      const key = String(student.tutor_id);
      const items = studentsByTutor.get(key) || [];
      items.push({ studentId: student.student_id, portalId: student.portal_id, fullName: student.full_name, assignmentId: student.assignment_id, status: student.status });
      studentsByTutor.set(key, items);
    }
    const portalIdByTutor = new Map(portalAccounts.map((account) => [String(account.teacherId), account.loginId]));
    const enrichedItems = items.map((item) => ({ ...item, portalId: portalIdByTutor.get(String(item._id)) || null, assignedStudentCount: studentsByTutor.get(String(item._id))?.length || 0, activeStudents: studentsByTutor.get(String(item._id)) || [] }));
    return res.json({ success: true, items: enrichedItems, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return next(error); }
};

export const downloadTeacherResume = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const teacher = await findTeacherById(req.params.id);
    if (!teacher?.resume?.storedName && !teacher?.resume?.fileId) return res.status(404).json({ success: false, message: "Resume not found." });
    if (teacher.resume.provider === "google_drive" || teacher.resume.fileId) {
      const { metadata, stream } = await getDriveFile(teacher.resume.fileId || teacher.resume.storedName);
      res.setHeader("Content-Type", metadata.mimeType || teacher.resume.mimeType);
      res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(teacher.resume.originalName)}`);
      return stream.pipe(res);
    }
    const resolved = path.resolve(resumeDirectory, teacher.resume.storedName);
    if (!resolved.startsWith(`${resumeDirectory}${path.sep}`)) return res.status(400).json({ success: false, message: "Invalid file path." });
    return res.download(resolved, teacher.resume.originalName);
  } catch (error) { return next(error); }
};

export const viewTeacherResume = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const teacher = await findTeacherById(req.params.id);
    if (!teacher?.resume?.storedName && !teacher?.resume?.fileId) return res.status(404).json({ success: false, message: "Resume not found." });
    if (teacher.resume.provider === "google_drive" || teacher.resume.fileId) {
      const { stream } = await getDriveFile(teacher.resume.fileId || teacher.resume.storedName);
      const mimeType = teacher.resume.mimeType || "application/octet-stream";
      res.setHeader("Content-Type", mimeType);
      res.setHeader("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(teacher.resume.originalName)}`);
      return stream.pipe(res);
    }
    const resolved = path.resolve(resumeDirectory, teacher.resume.storedName);
    if (!resolved.startsWith(`${resumeDirectory}${path.sep}`)) return res.status(400).json({ success: false, message: "Invalid file path." });

    const safeName = String(teacher.resume.originalName || "resume")
      .replace(/[\r\n"]/g, "_")
      .replace(/[^\x20-\x7E]/g, "_");
    const originalName = String(teacher.resume.originalName || "resume");
    const encodedName = encodeURIComponent(originalName).replace(/['()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
    const mimeType = teacher.resume.mimeType === "application/pdf" || originalName.toLowerCase().endsWith(".pdf")
      ? "application/pdf"
      : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    res.setHeader("Content-Type", mimeType);
    res.setHeader("Content-Disposition", `inline; filename="${safeName}"; filename*=UTF-8''${encodedName}`);
    return res.sendFile(resolved);
  } catch (error) { return next(error); }
};
