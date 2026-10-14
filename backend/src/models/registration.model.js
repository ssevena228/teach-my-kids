import mongoose from "mongoose";

const phonePattern = /^[6-9]\d{9}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const pincodePattern = /^\d{6}$/;

export const STUDENT_STATUSES = [
  "new",
  "contacted",
  "interested",
  "follow_up",
  "tutor_shortlisting",
  "teacher_assigned",
  "demo_scheduled",
  "demo_completed",
  "tuition_started",
  "on_hold",
  "not_interested",
  "closed",
];

export const TUTOR_VERIFICATION_STATUSES = ["pending_review", "verified", "rejected", "suspended"];
export const TUTOR_AVAILABILITY_STATUSES = ["available", "partially_available", "fully_occupied", "temporarily_unavailable", "inactive"];
export const LEAD_SOURCES = ["website", "phone", "whatsapp", "walk_in", "referral", "other"];

const statusHistorySchema = new mongoose.Schema({
  from: { type: String, default: null },
  to: { type: String, required: true },
  note: { type: String, trim: true, maxlength: 500 },
  changedBy: { type: String, required: true, trim: true },
  changedAt: { type: Date, default: Date.now },
}, { _id: false });

const resumeSchema = new mongoose.Schema({
  provider: { type: String, enum: ["local", "google_drive"], default: "local" },
  storedName: { type: String },
  fileId: { type: String },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
}, { _id: false });

const studentRegistrationSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    guardianName: { type: String, required: true, trim: true, maxlength: 100 },
    contactNumber: { type: String, required: true, trim: true, match: phonePattern, maxlength: 10, index: true },
    email: { type: String, required: true, trim: true, lowercase: true, match: emailPattern, maxlength: 254 },
    schoolName: { type: String, required: true, trim: true, maxlength: 160 },
    educationBoard: { type: String, required: true, enum: ["CBSE", "ICSE", "State Board", "Other"] },
    classGrade: { type: String, required: true, trim: true, maxlength: 80 },
    subjectSelection: { type: String, required: true, enum: ["all", "specific"] },
    subjects: [{ type: String, trim: true, maxlength: 60 }],
    tuitionMode: { type: String, required: true, enum: ["Home Tuition"] },
    addressLine: { type: String, required: true, trim: true, maxlength: 250 },
    locality: { type: String, required: true, trim: true, maxlength: 100 },
    city: { type: String, required: true, trim: true, maxlength: 100, default: "Lucknow" },
    state: { type: String, required: true, trim: true, maxlength: 100, default: "Uttar Pradesh" },
    pincode: { type: String, required: true, trim: true, match: pincodePattern },
    preferredBatchTime: { type: String, required: true, trim: true, maxlength: 100 },
    requestedTutorId: { type: mongoose.Schema.Types.ObjectId, ref: "FeaturedProfile", default: null },
    requestedTutorName: { type: String, trim: true, maxlength: 100 },
    status: { type: String, enum: STUDENT_STATUSES, default: "new", index: true },
    leadSource: { type: String, enum: LEAD_SOURCES, default: "website" },
    nextFollowUpAt: { type: Date, default: null },
    internalNotes: { type: String, trim: true, maxlength: 2000 },
    createdBy: { type: String, enum: ["public", "admin"], default: "public" },
    contactConsent: { type: Boolean, default: false },
    consentRecordedAt: { type: Date, default: null },
    statusHistory: { type: [statusHistorySchema], default: [] },
    deletedAt: { type: Date, default: null, index: true },
    deletedBy: { type: String, default: null },
  },
  { timestamps: true }
);

studentRegistrationSchema.index({ createdAt: -1 });
studentRegistrationSchema.index({ fullName: 1 });

const teacherRegistrationSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    mobileNumber: { type: String, required: true, trim: true, match: phonePattern, maxlength: 10, index: true },
    email: { type: String, required: true, trim: true, lowercase: true, match: emailPattern, maxlength: 254 },
    gender: { type: String, required: true, enum: ["Male", "Female", "Other"] },
    highestQualification: { type: String, required: true, trim: true, maxlength: 120 },
    teachingExperience: { type: Number, required: true, min: 0, max: 70 },
    subjects: [{ type: String, required: true, trim: true, maxlength: 60 }],
    specificTopics: { type: String, trim: true, maxlength: 500 },
    classesHandled: [{ type: String, required: true, trim: true, maxlength: 80 }],
    currentAddress: { type: String, required: true, trim: true, maxlength: 500 },
    addressLocality: { type: String, required: true, trim: true, maxlength: 100 },
    addressCity: { type: String, required: true, trim: true, maxlength: 100, default: "Lucknow" },
    addressState: { type: String, required: true, trim: true, maxlength: 100, default: "Uttar Pradesh" },
    addressPincode: { type: String, required: true, trim: true, match: pincodePattern },
    preferredLocations: [{ type: String, required: true, trim: true, maxlength: 100 }],
    teachingModes: [{ type: String, required: true, enum: ["Offline / At Student's Home"] }],
    expectedFee: { type: Number, min: 0, max: 1000000 },
    feeNegotiable: { type: Boolean, default: false },
    mobileVerified: { type: Boolean, default: false },
    resume: { type: resumeSchema, default: undefined },
    verificationStatus: { type: String, enum: TUTOR_VERIFICATION_STATUSES, default: "pending_review", index: true },
    availabilityStatus: { type: String, enum: TUTOR_AVAILABILITY_STATUSES, default: "available", index: true },
    leadSource: { type: String, enum: LEAD_SOURCES, default: "website" },
    internalNotes: { type: String, trim: true, maxlength: 2000 },
    createdBy: { type: String, enum: ["public", "admin"], default: "public" },
    contactConsent: { type: Boolean, default: false },
    consentRecordedAt: { type: Date, default: null },
    statusHistory: { type: [statusHistorySchema], default: [] },
    deletedAt: { type: Date, default: null, index: true },
    deletedBy: { type: String, default: null },
  },
  { timestamps: true }
);

teacherRegistrationSchema.index({ createdAt: -1 });
teacherRegistrationSchema.index({ fullName: 1 });

export const StudentRegistration = mongoose.model("StudentRegistration", studentRegistrationSchema);
export const TeacherRegistration = mongoose.model("TeacherRegistration", teacherRegistrationSchema);
