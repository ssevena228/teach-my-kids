import mongoose from "mongoose";
import fs from "node:fs/promises";
import path from "node:path";
import { ACTIVE_ASSIGNMENT_STATUSES, Assignment } from "../models/assignment.model.js";
import {
  LEAD_SOURCES,
  STUDENT_STATUSES,
  TUTOR_AVAILABILITY_STATUSES,
  TUTOR_VERIFICATION_STATUSES,
  StudentRegistration,
  TeacherRegistration,
} from "../models/registration.model.js";
import { deleteStoredFile, storeUploadedFile } from "../services/google-drive.service.js";

const clean = (value) => String(value ?? "").trim();
const list = (value) => (Array.isArray(value) ? value : value ? [value] : []).map(clean).filter(Boolean);
const phonePattern = /^[6-9]\d{9}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const pincodePattern = /^\d{6}$/;
const educationBoards = ["CBSE", "ICSE", "State Board", "Other"];
const subjectSelections = ["all", "specific"];
const tuitionModes = ["Home Tuition"];
const assignmentEntryStatuses = ["tutor_assigned", "demo_scheduled", "tuition_started"];
const feeCycles = ["hourly", "monthly"];
const commissionCycles = ["one_time", "monthly"];
const genders = ["Male", "Female", "Other"];
const tutorTeachingModes = ["Offline / At Student's Home"];

const validResumeSignature = async (file) => {
  if (!file) return false;
  if (file.buffer) {
    const header = file.buffer.subarray(0, 5);
    const extension = path.extname(file.originalname).toLowerCase();
    return extension === ".pdf" ? header.toString() === "%PDF-" : extension === ".docx" && header[0] === 0x50 && header[1] === 0x4b;
  }
  const handle = await fs.open(file.path, "r");
  try {
    const header = Buffer.alloc(5);
    await handle.read(header, 0, header.length, 0);
    const extension = path.extname(file.originalname).toLowerCase();
    return extension === ".pdf" ? header.toString() === "%PDF-" : extension === ".docx" && header[0] === 0x50 && header[1] === 0x4b;
  } finally { await handle.close(); }
};

const removeFile = async (filePath) => { if (filePath) await fs.unlink(filePath).catch(() => {}); };
const ensureDatabase = (res) => {
  if (mongoose.connection.readyState === 1) return true;
  res.status(503).json({ success: false, message: "Management service is temporarily unavailable." });
  return false;
};

export const getStudentProfile = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const [student, assignments] = await Promise.all([
      StudentRegistration.findOne({ _id: req.params.id, deletedAt: null }).lean(),
      Assignment.find({ studentEnquiryId: req.params.id }).sort({ createdAt: -1 }).populate("tutorId", "fullName mobileNumber email verificationStatus availabilityStatus").lean(),
    ]);
    if (!student) return res.status(404).json({ success: false, message: "Student enquiry not found." });
    return res.json({ success: true, student, assignments });
  } catch (error) { return next(error); }
};

export const getTutorProfile = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const [tutor, assignments] = await Promise.all([
      TeacherRegistration.findOne({ _id: req.params.id, deletedAt: null }).select("-resume.storedName -resume.fileId").lean(),
      Assignment.find({ tutorId: req.params.id }).sort({ createdAt: -1 }).populate("studentEnquiryId", "fullName guardianName contactNumber educationBoard classGrade subjects tuitionMode status").lean(),
    ]);
    if (!tutor) return res.status(404).json({ success: false, message: "Tutor profile not found." });
    return res.json({ success: true, tutor, assignments });
  } catch (error) { return next(error); }
};

export const updateStudentStatus = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const status = clean(req.body.status);
  const note = clean(req.body.note);
  const nextFollowUpAt = req.body.nextFollowUpAt || null;
  const demoScheduledAt = req.body.demoScheduledAt || null;
  const tuitionStartedAt = req.body.tuitionStartedAt || null;
  const agreedFee = req.body.agreedFee === "" || req.body.agreedFee == null ? null : Number(req.body.agreedFee);
  const tutorFee = req.body.tutorFee === "" || req.body.tutorFee == null ? null : Number(req.body.tutorFee);
  const feeCycle = clean(req.body.feeCycle) || "monthly";
  const tutorCommission = req.body.tutorCommission === "" || req.body.tutorCommission == null ? null : Number(req.body.tutorCommission);
  const commissionCycle = clean(req.body.commissionCycle) || "one_time";
  const commissionNotes = clean(req.body.commissionNotes);
  if (!STUDENT_STATUSES.includes(status)) return res.status(400).json({ success: false, message: "Please select a valid enquiry status." });
  if (nextFollowUpAt && Number.isNaN(new Date(nextFollowUpAt).getTime())) return res.status(400).json({ success: false, message: "Please enter a valid follow-up date." });
  if (status === "demo_scheduled" && (!demoScheduledAt || Number.isNaN(new Date(demoScheduledAt).getTime()))) return res.status(400).json({ success: false, message: "Please select a valid demo date and time." });
  if (status === "demo_scheduled" && new Date(demoScheduledAt).getTime() <= Date.now()) return res.status(400).json({ success: false, message: "Demo date and time must be in the future." });
  if (status === "tuition_started" && (!tuitionStartedAt || Number.isNaN(new Date(tuitionStartedAt).getTime()))) return res.status(400).json({ success: false, message: "Please enter the tuition start date." });
  if (status === "tuition_started" && (!Number.isFinite(agreedFee) || agreedFee <= 0)) return res.status(400).json({ success: false, message: "Please enter the fee charged to the parent/student." });
  if (status === "tuition_started" && (!Number.isFinite(tutorFee) || tutorFee <= 0)) return res.status(400).json({ success: false, message: "Please enter the agreed tutor payout." });
  if (status === "tuition_started" && !feeCycles.includes(feeCycle)) return res.status(400).json({ success: false, message: "Please select a valid fee cycle." });
  if (tutorCommission !== null && (!Number.isFinite(tutorCommission) || tutorCommission < 0)) return res.status(400).json({ success: false, message: "Tutor commission must be a valid positive amount or left blank." });
  if (tutorCommission !== null && !commissionCycles.includes(commissionCycle)) return res.status(400).json({ success: false, message: "Please select a valid commission schedule." });
  try {
    const [student, activeAssignment] = await Promise.all([
      StudentRegistration.findOne({ _id: req.params.id, deletedAt: null }),
      Assignment.findOne({ studentEnquiryId: req.params.id, active: true }),
    ]);
    if (!student) return res.status(404).json({ success: false, message: "Student enquiry not found." });
    if (student.status !== status && ["not_interested", "closed"].includes(status) && note.length < 3) return res.status(400).json({ success: false, message: "A reason is required when closing or marking an enquiry not interested." });
    const assignmentStatusMap = {
      teacher_assigned: "tutor_assigned",
      demo_scheduled: "demo_scheduled",
      demo_completed: "demo_completed",
      tuition_started: "tuition_started",
    };
    if (assignmentStatusMap[status] && !activeAssignment) return res.status(409).json({ success: false, message: "Assign a tutor before selecting this status." });
    const from = student.status;
    const internalNotes = note ? [student.internalNotes, note].filter(Boolean).join("\n").slice(-2000) : student.internalNotes;
    if (activeAssignment && assignmentStatusMap[status] && activeAssignment.status !== assignmentStatusMap[status]) {
      const previousAssignmentStatus = activeAssignment.status;
      activeAssignment.status = assignmentStatusMap[status];
      activeAssignment.history.push({ from: previousAssignmentStatus, to: activeAssignment.status, note, changedBy: req.user.username });
    }
    if (activeAssignment && status === "demo_scheduled") activeAssignment.demoScheduledAt = demoScheduledAt;
    if (activeAssignment && status === "tuition_started") {
      activeAssignment.tuitionStartedAt = tuitionStartedAt;
      activeAssignment.agreedFee = agreedFee;
      activeAssignment.tutorFee = tutorFee;
      activeAssignment.feeCycle = feeCycle;
      activeAssignment.tutorCommission = tutorCommission;
      activeAssignment.commissionCycle = commissionCycle;
      activeAssignment.commissionNotes = commissionNotes || undefined;
    }
    if (activeAssignment && ["not_interested", "closed"].includes(status)) {
      const previousAssignmentStatus = activeAssignment.status;
      activeAssignment.status = status === "closed" && previousAssignmentStatus === "tuition_started" ? "completed" : "cancelled";
      activeAssignment.active = false;
      activeAssignment.history.push({ from: previousAssignmentStatus, to: activeAssignment.status, note, changedBy: req.user.username });
    }
    if (activeAssignment?.isModified()) await activeAssignment.save();
    const workflowUpdate = { $set: { status, nextFollowUpAt, internalNotes } };
    if (from !== status) workflowUpdate.$push = { statusHistory: { from, to: status, note, changedBy: req.user.username } };
    const updateResult = await StudentRegistration.updateOne({ _id: student._id, deletedAt: null }, workflowUpdate);
    if (!updateResult.matchedCount) return res.status(409).json({ success: false, message: "Student profile changed while saving. Refresh and try again." });
    return res.json({ success: true, message: "Student status updated.", student: { ...student.toObject(), status, nextFollowUpAt, internalNotes } });
  } catch (error) { return next(error); }
};

export const updateTutorStatus = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const verificationStatus = clean(req.body.verificationStatus);
  const availabilityStatus = clean(req.body.availabilityStatus);
  const note = clean(req.body.note);
  if (!TUTOR_VERIFICATION_STATUSES.includes(verificationStatus)) return res.status(400).json({ success: false, message: "Please select a valid verification status." });
  if (!TUTOR_AVAILABILITY_STATUSES.includes(availabilityStatus)) return res.status(400).json({ success: false, message: "Please select a valid availability status." });
  if ((["rejected", "suspended"].includes(verificationStatus) || availabilityStatus === "inactive") && note.length < 3) return res.status(400).json({ success: false, message: "A reason is required for this status." });
  try {
    const tutor = await TeacherRegistration.findOne({ _id: req.params.id, deletedAt: null });
    if (!tutor) return res.status(404).json({ success: false, message: "Tutor profile not found." });
    if (tutor.verificationStatus !== verificationStatus) tutor.statusHistory.push({ from: `verification:${tutor.verificationStatus}`, to: `verification:${verificationStatus}`, note, changedBy: req.user.username });
    if (tutor.availabilityStatus !== availabilityStatus) tutor.statusHistory.push({ from: `availability:${tutor.availabilityStatus}`, to: `availability:${availabilityStatus}`, note, changedBy: req.user.username });
    tutor.verificationStatus = verificationStatus;
    tutor.availabilityStatus = availabilityStatus;
    if (note) tutor.internalNotes = [tutor.internalNotes, note].filter(Boolean).join("\n").slice(-2000);
    await tutor.save();
    return res.json({ success: true, message: "Tutor status updated.", tutor });
  } catch (error) { return next(error); }
};

export const listAssignableTutors = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const tutors = await TeacherRegistration.find({
      deletedAt: null,
      verificationStatus: "verified",
      availabilityStatus: { $in: ["available", "partially_available"] },
    }).select("fullName mobileNumber subjects classesHandled preferredLocations teachingModes availabilityStatus").sort({ fullName: 1 }).limit(200).lean();
    return res.json({ success: true, tutors });
  } catch (error) { return next(error); }
};

export const updateStudentProfile = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const data = {
    fullName: clean(req.body.fullName), guardianName: clean(req.body.guardianName),
    contactNumber: clean(req.body.contactNumber), email: clean(req.body.email).toLowerCase(),
    schoolName: clean(req.body.schoolName), educationBoard: clean(req.body.educationBoard),
    classGrade: clean(req.body.classGrade), subjectSelection: clean(req.body.subjectSelection),
    subjects: list(req.body.subjects), tuitionMode: clean(req.body.tuitionMode),
    preferredBatchTime: clean(req.body.preferredBatchTime), addressLine: clean(req.body.addressLine),
    locality: clean(req.body.locality), city: clean(req.body.city), state: clean(req.body.state),
    pincode: clean(req.body.pincode), status: clean(req.body.status), leadSource: clean(req.body.leadSource),
    nextFollowUpAt: req.body.nextFollowUpAt || null, internalNotes: clean(req.body.internalNotes),
  };
  const invalid =
    (data.fullName.length < 2 ? "Please enter a valid student name." : null) ||
    (!data.guardianName || !data.schoolName || !data.educationBoard || !data.classGrade || !data.preferredBatchTime || !data.addressLine || !data.locality || !data.city || !data.state ? "Please complete all required fields." : null) ||
    (!phonePattern.test(data.contactNumber) ? "Please enter a valid 10-digit mobile number." : null) ||
    (!emailPattern.test(data.email) ? "Please enter a valid email address." : null) ||
    (!pincodePattern.test(data.pincode) ? "Please enter a valid 6-digit pincode." : null) ||
    (!educationBoards.includes(data.educationBoard) ? "Please select a valid education board." : null) ||
    (!subjectSelections.includes(data.subjectSelection) ? "Please select a valid subject requirement." : null) ||
    (!tuitionModes.includes(data.tuitionMode) ? "Please select a valid tuition mode." : null) ||
    (data.subjectSelection === "specific" && !data.subjects.length ? "Please add at least one subject." : null) ||
    (!STUDENT_STATUSES.includes(data.status) ? "Please select a valid enquiry status." : null) ||
    (!LEAD_SOURCES.includes(data.leadSource) ? "Please select a valid lead source." : null) ||
    (data.nextFollowUpAt && Number.isNaN(new Date(data.nextFollowUpAt).getTime()) ? "Please enter a valid follow-up date." : null);
  if (invalid) return res.status(400).json({ success: false, message: invalid });
  if (data.subjectSelection === "all") data.subjects = [];
  try {
    const student = await StudentRegistration.findOne({ _id: req.params.id, deletedAt: null });
    if (!student) return res.status(404).json({ success: false, message: "Student enquiry not found." });
    if (data.status !== student.status) return res.status(400).json({ success: false, message: "Change enquiry status from View Profile so workflow history remains accurate." });
    Object.assign(student, data);
    await student.save();
    return res.json({ success: true, message: "Student profile updated successfully.", student });
  } catch (error) { return next(error); }
};

export const updateTutorProfile = async (req, res, next) => {
  let storedResume;
  const discardUpload = () => removeFile(req.file?.path);
  if (!ensureDatabase(res)) { await discardUpload(); return; }
  const data = {
    fullName: clean(req.body.fullName), mobileNumber: clean(req.body.mobileNumber),
    email: clean(req.body.email).toLowerCase(), gender: clean(req.body.gender),
    highestQualification: clean(req.body.highestQualification), teachingExperience: Number(req.body.teachingExperience),
    subjects: list(req.body.subjects), specificTopics: clean(req.body.specificTopics),
    classesHandled: list(req.body.classesHandled), currentAddress: clean(req.body.currentAddress),
    addressLocality: clean(req.body.addressLocality), addressCity: clean(req.body.addressCity),
    addressState: clean(req.body.addressState), addressPincode: clean(req.body.addressPincode),
    preferredLocations: list(req.body.preferredLocations),
    teachingModes: list(req.body.teachingModes),
    expectedFee: req.body.expectedFee === "" || req.body.expectedFee == null ? undefined : Number(req.body.expectedFee),
    feeNegotiable: String(req.body.feeNegotiable) === "true", mobileVerified: String(req.body.mobileVerified) === "true",
    verificationStatus: clean(req.body.verificationStatus), availabilityStatus: clean(req.body.availabilityStatus),
    leadSource: clean(req.body.leadSource), internalNotes: clean(req.body.internalNotes),
  };
  const invalid =
    (data.fullName.length < 2 ? "Please enter a valid tutor name." : null) ||
    (!phonePattern.test(data.mobileNumber) ? "Please enter a valid 10-digit mobile number." : null) ||
    (!emailPattern.test(data.email) ? "Please enter a valid email address." : null) ||
    (!genders.includes(data.gender) || !data.highestQualification || !data.currentAddress || !data.addressLocality || !data.addressCity || !data.addressState ? "Please complete all required fields." : null) ||
    (!Number.isFinite(data.teachingExperience) || data.teachingExperience < 0 ? "Teaching experience must be a valid number." : null) ||
    (!pincodePattern.test(data.addressPincode) ? "Please enter a valid 6-digit pincode." : null) ||
    (!data.subjects.length || !data.classesHandled.length || !data.preferredLocations.length || !data.teachingModes.length ? "Please complete subjects, classes, locations and teaching modes." : null) ||
    (data.teachingModes.some((mode) => !tutorTeachingModes.includes(mode)) ? "Please select valid teaching modes." : null) ||
    (data.expectedFee !== undefined && (!Number.isFinite(data.expectedFee) || data.expectedFee < 0) ? "Expected fee must be a valid amount." : null) ||
    (!TUTOR_VERIFICATION_STATUSES.includes(data.verificationStatus) ? "Please select a valid verification status." : null) ||
    (!TUTOR_AVAILABILITY_STATUSES.includes(data.availabilityStatus) ? "Please select a valid availability status." : null) ||
    (!LEAD_SOURCES.includes(data.leadSource) ? "Please select a valid lead source." : null);
  if (invalid) { await discardUpload(); return res.status(400).json({ success: false, message: invalid }); }
  if (req.file && !(await validResumeSignature(req.file).catch(() => false))) { await discardUpload(); return res.status(400).json({ success: false, message: "The uploaded file is not a valid PDF or DOCX resume." }); }
  try {
    const tutor = await TeacherRegistration.findOne({ _id: req.params.id, deletedAt: null });
    if (!tutor) { await discardUpload(); return res.status(404).json({ success: false, message: "Tutor profile not found." }); }
    const oldResume = req.file && tutor.resume ? tutor.resume.toObject?.() || { ...tutor.resume } : null;
    const oldVerification = tutor.verificationStatus;
    const oldAvailability = tutor.availabilityStatus;
    Object.assign(tutor, data);
    if (req.file) {
      storedResume = await storeUploadedFile(req.file, "teacher-cv");
      tutor.resume = { provider: storedResume.provider, storedName: storedResume.storedName, fileId: storedResume.fileId, originalName: req.file.originalname, mimeType: req.file.mimetype, size: req.file.size };
    }
    if (oldVerification !== data.verificationStatus) tutor.statusHistory.push({ from: `verification:${oldVerification}`, to: `verification:${data.verificationStatus}`, note: "Changed while editing profile", changedBy: req.user.username });
    if (oldAvailability !== data.availabilityStatus) tutor.statusHistory.push({ from: `availability:${oldAvailability}`, to: `availability:${data.availabilityStatus}`, note: "Changed while editing profile", changedBy: req.user.username });
    await tutor.save();
    if (oldResume) await deleteStoredFile({ ...oldResume, category: "teacher-cv" });
    return res.json({ success: true, message: "Tutor profile updated successfully.", tutor });
  } catch (error) { if (storedResume) await deleteStoredFile({ ...storedResume, category: "teacher-cv" }); await discardUpload(); return next(error); }
};

export const deleteStudentProfile = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const student = await StudentRegistration.findOne({ _id: req.params.id, deletedAt: null });
    if (!student) return res.status(404).json({ success: false, message: "Student enquiry not found." });
    const assignment = await Assignment.findOne({ studentEnquiryId: student._id, active: true });
    if (assignment) {
      const previousAssignmentStatus = assignment.status;
      assignment.active = false; assignment.status = "cancelled";
      assignment.history.push({ from: previousAssignmentStatus, to: "cancelled", note: "Student profile deleted by admin", changedBy: req.user.username });
      await assignment.save();
    }
    await StudentRegistration.updateOne({ _id: student._id, deletedAt: null }, {
      $set: { deletedAt: new Date(), deletedBy: req.user.username },
      $push: { statusHistory: { from: student.status, to: "deleted", note: "Profile deleted by admin", changedBy: req.user.username } },
    });
    return res.json({ success: true, message: "Student profile deleted successfully." });
  } catch (error) { return next(error); }
};

export const deleteTutorProfile = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const tutor = await TeacherRegistration.findOne({ _id: req.params.id, deletedAt: null });
    if (!tutor) return res.status(404).json({ success: false, message: "Tutor profile not found." });
    const activeAssignments = await Assignment.countDocuments({ tutorId: tutor._id, active: true });
    if (activeAssignments) return res.status(409).json({ success: false, message: "Reassign or close this tutor's active students before deleting the profile." });
    const previousAvailability = tutor.availabilityStatus;
    tutor.deletedAt = new Date(); tutor.deletedBy = req.user.username; tutor.availabilityStatus = "inactive";
    tutor.statusHistory.push({ from: `availability:${previousAvailability}`, to: "deleted", note: "Profile deleted by admin", changedBy: req.user.username });
    await tutor.save();
    return res.json({ success: true, message: "Tutor profile deleted successfully." });
  } catch (error) { return next(error); }
};

export const assignTutor = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const studentId = clean(req.body.studentId);
  const tutorId = clean(req.body.tutorId);
  const tuitionMode = clean(req.body.tuitionMode);
  const subjects = Array.isArray(req.body.subjects) ? req.body.subjects.map(clean).filter(Boolean) : [];
  const notes = clean(req.body.notes);
  const demoScheduledAt = req.body.demoScheduledAt || null;
  const tuitionStartedAt = req.body.tuitionStartedAt || null;
  const agreedFee = req.body.agreedFee === "" || req.body.agreedFee == null ? null : Number(req.body.agreedFee);
  const tutorFee = req.body.tutorFee === "" || req.body.tutorFee == null ? null : Number(req.body.tutorFee);
  const feeCycle = clean(req.body.feeCycle) || "monthly";
  const tutorCommission = req.body.tutorCommission === "" || req.body.tutorCommission == null ? null : Number(req.body.tutorCommission);
  const commissionCycle = clean(req.body.commissionCycle) || "one_time";
  const commissionNotes = clean(req.body.commissionNotes);
  const requestedStatus = clean(req.body.assignmentStatus);
  const assignmentStatus = requestedStatus || (demoScheduledAt ? "demo_scheduled" : "tutor_assigned");
  const reopenEnquiry = String(req.body.reopenEnquiry) === "true";
  if (!mongoose.isValidObjectId(studentId) || !mongoose.isValidObjectId(tutorId)) return res.status(400).json({ success: false, message: "Please select a valid student and tutor." });
  if (!tuitionModes.includes(tuitionMode)) return res.status(400).json({ success: false, message: "Please select a valid tuition mode." });
  if (!assignmentEntryStatuses.includes(assignmentStatus)) return res.status(400).json({ success: false, message: "Please select a valid assignment stage." });
  if (assignmentStatus === "demo_scheduled" && (!demoScheduledAt || Number.isNaN(new Date(demoScheduledAt).getTime()))) return res.status(400).json({ success: false, message: "Please enter a valid demo date." });
  if (assignmentStatus === "demo_scheduled" && new Date(demoScheduledAt).getTime() <= Date.now()) return res.status(400).json({ success: false, message: "Demo date must be in the future." });
  if (assignmentStatus === "tuition_started" && (!tuitionStartedAt || Number.isNaN(new Date(tuitionStartedAt).getTime()))) return res.status(400).json({ success: false, message: "Please enter the tuition start date." });
  if (assignmentStatus === "tuition_started" && (!Number.isFinite(agreedFee) || agreedFee <= 0)) return res.status(400).json({ success: false, message: "Please enter the fee charged to the parent/student." });
  if (assignmentStatus === "tuition_started" && (!Number.isFinite(tutorFee) || tutorFee <= 0)) return res.status(400).json({ success: false, message: "Please enter the agreed tutor payout." });
  if (assignmentStatus === "tuition_started" && !feeCycles.includes(feeCycle)) return res.status(400).json({ success: false, message: "Please select a valid fee cycle." });
  if (tutorCommission !== null && (!Number.isFinite(tutorCommission) || tutorCommission < 0)) return res.status(400).json({ success: false, message: "Tutor commission must be a valid positive amount or left blank." });
  if (tutorCommission !== null && !commissionCycles.includes(commissionCycle)) return res.status(400).json({ success: false, message: "Please select a valid commission schedule." });
  try {
    const [student, tutor, activeAssignment] = await Promise.all([
      StudentRegistration.findOne({ _id: studentId, deletedAt: null }),
      TeacherRegistration.findOne({ _id: tutorId, deletedAt: null }),
      Assignment.findOne({ studentEnquiryId: studentId, active: true, status: { $in: ACTIVE_ASSIGNMENT_STATUSES } }),
    ]);
    if (!student) return res.status(404).json({ success: false, message: "Student enquiry not found." });
    if (!tutor) return res.status(404).json({ success: false, message: "Tutor profile not found." });
    if (["not_interested", "closed"].includes(student.status) && !reopenEnquiry) return res.status(409).json({ success: false, message: "Confirm reopening this enquiry before assigning a tutor." });
    if (tutor.verificationStatus !== "verified" || !["available", "partially_available"].includes(tutor.availabilityStatus)) return res.status(409).json({ success: false, message: "Only verified and available tutors can be assigned." });
    const offeredMode = "Offline / At Student's Home";
    if (!tutor.teachingModes.includes(offeredMode)) return res.status(409).json({ success: false, message: `${tutor.fullName} does not offer the selected tuition mode.` });
    if (activeAssignment) return res.status(409).json({ success: false, message: "This enquiry already has an active tutor assignment." });
    const assignment = await Assignment.create({
      studentEnquiryId: studentId, tutorId, subjects, tuitionMode,
      status: assignmentStatus, active: true,
      demoScheduledAt: assignmentStatus === "demo_scheduled" ? demoScheduledAt : null,
      tuitionStartedAt: assignmentStatus === "tuition_started" ? tuitionStartedAt : null,
      agreedFee: assignmentStatus === "tuition_started" ? agreedFee : null,
      tutorFee: assignmentStatus === "tuition_started" ? tutorFee : null,
      feeCycle,
      tutorCommission: assignmentStatus === "tuition_started" ? tutorCommission : null,
      commissionCycle,
      commissionNotes: assignmentStatus === "tuition_started" ? commissionNotes : undefined,
      notes, assignedBy: req.user.username,
      history: [{ from: null, to: assignmentStatus, note: notes || "Tutor assigned", changedBy: req.user.username }],
    });
    const previousStatus = student.status;
    const nextStudentStatus = { tutor_assigned: "teacher_assigned", demo_scheduled: "demo_scheduled", tuition_started: "tuition_started" }[assignmentStatus];
    const reopenNote = ["not_interested", "closed"].includes(previousStatus) ? "Enquiry reopened and " : "";
    try {
      const updateResult = await StudentRegistration.updateOne({ _id: student._id, deletedAt: null }, {
        $set: { status: nextStudentStatus },
        $push: { statusHistory: { from: previousStatus, to: nextStudentStatus, note: `${reopenNote}assigned to ${tutor.fullName}`, changedBy: req.user.username } },
      });
      if (!updateResult.matchedCount) throw Object.assign(new Error("Student profile changed while assigning the tutor."), { status: 409 });
    } catch (saveError) {
      await Assignment.deleteOne({ _id: assignment._id }).catch(() => {});
      throw saveError;
    }
    return res.status(201).json({ success: true, message: `${tutor.fullName} assigned successfully.`, assignment });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "This enquiry already has an active tutor assignment." });
    return next(error);
  }
};

export const reassignTutor = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const assignmentId = clean(req.params.id);
  const tutorId = clean(req.body.tutorId);
  const tuitionMode = clean(req.body.tuitionMode);
  const effectiveFrom = req.body.effectiveFrom || null;
  const reason = clean(req.body.reason);
  const agreedFee = req.body.agreedFee === "" || req.body.agreedFee == null ? null : Number(req.body.agreedFee);
  const tutorFee = req.body.tutorFee === "" || req.body.tutorFee == null ? null : Number(req.body.tutorFee);
  const feeCycle = clean(req.body.feeCycle) || "monthly";
  const tutorCommission = req.body.tutorCommission === "" || req.body.tutorCommission == null ? null : Number(req.body.tutorCommission);
  const commissionCycle = clean(req.body.commissionCycle) || "one_time";
  const commissionNotes = clean(req.body.commissionNotes);

  if (!mongoose.isValidObjectId(assignmentId) || !mongoose.isValidObjectId(tutorId)) return res.status(400).json({ success: false, message: "Please select a valid active assignment and new tutor." });
  if (!tuitionModes.includes(tuitionMode)) return res.status(400).json({ success: false, message: "Please select a valid tuition mode." });
  if (!effectiveFrom || Number.isNaN(new Date(effectiveFrom).getTime())) return res.status(400).json({ success: false, message: "Please enter the teacher change date." });
  if (new Date(effectiveFrom).getTime() > Date.now() + 24 * 60 * 60 * 1000) return res.status(400).json({ success: false, message: "Teacher change date cannot be in the future." });
  if (reason.length < 3) return res.status(400).json({ success: false, message: "Please enter a reason for changing the tutor." });
  if (tutorCommission !== null && (!Number.isFinite(tutorCommission) || tutorCommission < 0)) return res.status(400).json({ success: false, message: "Tutor commission must be a valid positive amount or left blank." });
  if (tutorCommission !== null && !commissionCycles.includes(commissionCycle)) return res.status(400).json({ success: false, message: "Please select a valid commission schedule." });

  try {
    const currentAssignment = await Assignment.findOne({ _id: assignmentId, active: true });
    if (!currentAssignment) return res.status(404).json({ success: false, message: "Active assignment not found. Refresh the profile and try again." });
    if (String(currentAssignment.tutorId) === tutorId) return res.status(400).json({ success: false, message: "Please select a different tutor." });

    const [student, tutor] = await Promise.all([
      StudentRegistration.findOne({ _id: currentAssignment.studentEnquiryId, deletedAt: null }),
      TeacherRegistration.findOne({ _id: tutorId, deletedAt: null }),
    ]);
    if (!student) return res.status(404).json({ success: false, message: "Student enquiry not found." });
    if (!tutor) return res.status(404).json({ success: false, message: "New tutor profile not found." });
    if (tutor.verificationStatus !== "verified" || !["available", "partially_available"].includes(tutor.availabilityStatus)) return res.status(409).json({ success: false, message: "Only verified and available tutors can be assigned." });
    const offeredMode = "Offline / At Student's Home";
    if (!tutor.teachingModes.includes(offeredMode)) return res.status(409).json({ success: false, message: `${tutor.fullName} does not offer ${tuitionMode}. Select a compatible mode.` });

    if (currentAssignment.status === "tuition_started") {
      if (!Number.isFinite(agreedFee) || agreedFee <= 0) return res.status(400).json({ success: false, message: "Please enter the fee charged to the parent/student." });
      if (!Number.isFinite(tutorFee) || tutorFee <= 0) return res.status(400).json({ success: false, message: "Please enter the new tutor payout." });
      if (!feeCycles.includes(feeCycle)) return res.status(400).json({ success: false, message: "Please select a valid fee cycle." });
    }

    const previousStatus = currentAssignment.status;
    const previousHistoryLength = currentAssignment.history.length;
    currentAssignment.active = false;
    currentAssignment.status = "reassigned";
    currentAssignment.endedAt = effectiveFrom;
    currentAssignment.endReason = reason;
    currentAssignment.history.push({ from: previousStatus, to: "reassigned", note: reason, changedBy: req.user.username });
    await currentAssignment.save();

    let replacement = null;
    try {
      replacement = await Assignment.create({
        studentEnquiryId: currentAssignment.studentEnquiryId,
        tutorId,
        subjects: currentAssignment.subjects,
        tuitionMode,
        status: previousStatus,
        active: true,
        demoScheduledAt: currentAssignment.demoScheduledAt,
        tuitionStartedAt: currentAssignment.tuitionStartedAt,
        agreedFee: previousStatus === "tuition_started" ? agreedFee : currentAssignment.agreedFee,
        tutorFee: previousStatus === "tuition_started" ? tutorFee : currentAssignment.tutorFee,
        feeCycle,
        tutorCommission: previousStatus === "tuition_started" ? tutorCommission : currentAssignment.tutorCommission,
        commissionCycle,
        commissionNotes: previousStatus === "tuition_started" ? commissionNotes || undefined : currentAssignment.commissionNotes,
        effectiveFrom,
        previousAssignmentId: currentAssignment._id,
        notes: currentAssignment.notes,
        assignedBy: req.user.username,
        history: [{ from: null, to: previousStatus, note: `Reassigned to ${tutor.fullName}: ${reason}`, changedBy: req.user.username }],
      });
      const updateResult = await StudentRegistration.updateOne({ _id: student._id, deletedAt: null }, {
        $push: { statusHistory: { from: student.status, to: student.status, note: `Tutor changed to ${tutor.fullName}: ${reason}`, changedBy: req.user.username } },
      });
      if (!updateResult.matchedCount) throw Object.assign(new Error("Student profile changed while replacing the tutor."), { status: 409 });
      return res.status(201).json({ success: true, message: `Tutor changed to ${tutor.fullName} successfully.`, assignment: replacement });
    } catch (createError) {
      if (replacement?._id) await Assignment.deleteOne({ _id: replacement._id }).catch(() => {});
      currentAssignment.active = true;
      currentAssignment.status = previousStatus;
      currentAssignment.endedAt = null;
      currentAssignment.endReason = undefined;
      currentAssignment.history.splice(previousHistoryLength);
      await currentAssignment.save().catch(() => {});
      throw createError;
    }
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "This student already has another active tutor assignment." });
    return next(error);
  }
};
