import fs from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";
import {
  LEAD_SOURCES,
  STUDENT_STATUSES,
  TUTOR_AVAILABILITY_STATUSES,
  TUTOR_VERIFICATION_STATUSES,
  StudentRegistration,
  TeacherRegistration,
} from "../models/registration.model.js";
import { resumeDirectory } from "../middleware/upload.middleware.js";
import { Assignment } from "../models/assignment.model.js";
import { Subject } from "../models/subject.model.js";
import { AcademicClass } from "../models/academic-class.model.js";
import { createAdminNotification } from "../services/notification.service.js";
import { deleteStoredFile, getDriveFile, storeUploadedFile } from "../services/google-drive.service.js";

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
  const active = await Subject.find({ normalizedName: { $in: requested }, isActive: true }).select("normalizedName").lean();
  const available = new Set(active.map((subject) => subject.normalizedName));
  return subjects.filter((subject) => !available.has(subject.toLocaleLowerCase("en-IN")));
};
const inactiveClassNames = async (classes) => {
  const requested = [...new Set(classes.map((item) => item.toLocaleLowerCase("en-IN")))];
  if (!requested.length) return [];
  const active = await AcademicClass.find({ normalizedName: { $in: requested }, isActive: true }).select("normalizedName").lean();
  const available = new Set(active.map((item) => item.normalizedName));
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
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ success: false, message: "Registration service is temporarily unavailable." });
    return false;
  }
  return true;
};

const commonValidation = ({ name, phone, email }) => {
  if (name.length < 2) return "Please enter a valid full name.";
  if (!phonePattern.test(phone)) return "Please enter a valid 10-digit Indian mobile number.";
  if (!emailPattern.test(email)) return "Please enter a valid email address.";
  return null;
};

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
  if (!data.guardianName || !data.schoolName || !data.educationBoard || !data.classGrade || !data.tuitionMode || !data.addressLine || !data.locality || !data.preferredBatchTime) {
    return res.status(400).json({ success: false, message: "Please complete all required fields." });
  }
  if (!pincodePattern.test(data.pincode)) return res.status(400).json({ success: false, message: "Please enter a valid 6-digit pincode." });
  if (data.requestedTutorId && !mongoose.isValidObjectId(data.requestedTutorId)) return res.status(400).json({ success: false, message: "The requested tutor is invalid." });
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
    const registration = await StudentRegistration.create(data);
    await createAdminNotification({
      type: "student_registration",
      title: "New student enquiry",
      message: `${registration.fullName} requested ${registration.subjectSelection === "all" ? "all subjects" : registration.subjects.join(", ")} tuition for ${registration.classGrade}.`,
      link: "/admin/students",
      entityId: registration._id,
    });
    return res.status(201).json({ success: true, id: registration.id, message: isAdminEntry ? "Student enquiry added successfully." : "Your tuition request has been submitted. Our team will contact you shortly." });
  } catch (error) {
    return next(error);
  }
};

export const createTeacherRegistration = async (req, res, next) => {
  let storedResume;
  const removeUploadedFile = async () => {
    if (req.file?.path) await fs.unlink(req.file.path).catch(() => {});
  };

  if (mongoose.connection.readyState !== 1) {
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
    (!Number.isFinite(data.teachingExperience) || data.teachingExperience < 0 ? "Teaching experience must be a valid number." : null) ||
    (!pincodePattern.test(data.addressPincode) ? "Please enter a valid 6-digit pincode." : null) ||
    (data.subjects.length === 0 ? "Select at least one subject." : null) ||
    (data.subjects.length > 20 ? "Select no more than 20 subjects." : null) ||
    (data.classesHandled.length === 0 ? "Select at least one class group." : null) ||
    (data.classesHandled.length > 20 ? "Select no more than 20 class groups." : null) ||
    (data.preferredLocations.length === 0 ? "Add at least one preferred teaching location." : null) ||
    (data.preferredLocations.length > 20 ? "Add no more than 20 preferred teaching locations." : null) ||
    (data.teachingModes.length === 0 ? "Select at least one teaching mode." : null) ||
    (data.teachingModes.some((mode) => !tutorTeachingModes.includes(mode)) ? "Please select valid teaching modes." : null) ||
    (data.expectedFee !== undefined && (!Number.isFinite(data.expectedFee) || data.expectedFee < 0) ? "Expected fee must be a valid amount." : null) ||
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
    const registration = await TeacherRegistration.create({ ...data, resume });
    await createAdminNotification({
      type: "tutor_registration",
      title: "New tutor registration",
      message: `${registration.fullName} registered to teach ${registration.subjects.join(", ")}.`,
      link: "/admin/teachers",
      entityId: registration._id,
    });
    return res.status(201).json({ success: true, id: registration.id, message: isAdminEntry ? "Tutor profile added successfully." : "Your tutor profile has been submitted for review." });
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

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getListOptions = (req, allowedSortFields) => {
  const { page, limit } = getPagination(req);
  const requestedSort = clean(req.query.sortBy);
  const sortBy = allowedSortFields.includes(requestedSort) ? requestedSort : "createdAt";
  const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;
  const search = clean(req.query.search).slice(0, 80);
  return { page, limit, sort: { [sortBy]: sortOrder }, search };
};

export const listStudents = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const { page, limit, sort, search } = getListOptions(req, ["createdAt", "fullName", "classGrade", "status"]);
    const requestedStatus = clean(req.query.status);
    const filter = {
      deletedAt: null,
      ...(STUDENT_STATUSES.includes(requestedStatus) ? { status: requestedStatus } : {}),
      ...(search ? { $or: ["fullName", "guardianName", "contactNumber", "email", "schoolName", "classGrade", "locality"].map((field) => ({ [field]: { $regex: escapeRegex(search), $options: "i" } })) } : {}),
    };
    const [items, total] = await Promise.all([
      StudentRegistration.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      StudentRegistration.countDocuments(filter),
    ]);
    const assignments = await Assignment.find({ studentEnquiryId: { $in: items.map((item) => item._id) }, active: true }).select("studentEnquiryId tutorId status").populate("tutorId", "fullName mobileNumber").lean();
    const assignmentByStudent = new Map(assignments.map((assignment) => [String(assignment.studentEnquiryId), assignment]));
    const enrichedItems = items.map((item) => ({ ...item, activeAssignment: assignmentByStudent.get(String(item._id)) || null }));
    return res.json({ success: true, items: enrichedItems, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return next(error); }
};

export const listTeachers = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const { page, limit, sort, search } = getListOptions(req, ["createdAt", "fullName", "teachingExperience", "verificationStatus", "availabilityStatus"]);
    const requestedVerification = clean(req.query.verificationStatus);
    const requestedAvailability = clean(req.query.availabilityStatus);
    const filter = {
      deletedAt: null,
      ...(TUTOR_VERIFICATION_STATUSES.includes(requestedVerification) ? { verificationStatus: requestedVerification } : {}),
      ...(TUTOR_AVAILABILITY_STATUSES.includes(requestedAvailability) ? { availabilityStatus: requestedAvailability } : {}),
      ...(search ? { $or: ["fullName", "mobileNumber", "email", "highestQualification", "subjects", "preferredLocations"].map((field) => ({ [field]: { $regex: escapeRegex(search), $options: "i" } })) } : {}),
    };
    const [items, total] = await Promise.all([
      TeacherRegistration.find(filter).select("-resume.storedName -resume.fileId").sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      TeacherRegistration.countDocuments(filter),
    ]);
    const counts = await Assignment.aggregate([
      { $match: { tutorId: { $in: items.map((item) => item._id) }, active: true } },
      { $group: { _id: "$tutorId", count: { $sum: 1 } } },
    ]);
    const countByTutor = new Map(counts.map((item) => [String(item._id), item.count]));
    const enrichedItems = items.map((item) => ({ ...item, assignedStudentCount: countByTutor.get(String(item._id)) || 0 }));
    return res.json({ success: true, items: enrichedItems, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return next(error); }
};

export const downloadTeacherResume = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const teacher = await TeacherRegistration.findOne({ _id: req.params.id, deletedAt: null }).lean();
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
    const teacher = await TeacherRegistration.findOne({ _id: req.params.id, deletedAt: null }).lean();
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
