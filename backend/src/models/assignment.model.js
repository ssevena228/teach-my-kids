import mongoose from "mongoose";

export const ASSIGNMENT_STATUSES = [
  "tutor_assigned", "demo_scheduled", "demo_rescheduled", "demo_completed",
  "awaiting_feedback", "tuition_started", "paused", "completed", "cancelled", "reassigned",
];

export const ACTIVE_ASSIGNMENT_STATUSES = [
  "tutor_assigned", "demo_scheduled", "demo_rescheduled", "demo_completed",
  "awaiting_feedback", "tuition_started", "paused",
];

const assignmentHistorySchema = new mongoose.Schema({
  from: { type: String, default: null },
  to: { type: String, required: true },
  note: { type: String, trim: true, maxlength: 500 },
  changedBy: { type: String, required: true },
  changedAt: { type: Date, default: Date.now },
}, { _id: false });

const assignmentSchema = new mongoose.Schema({
  studentEnquiryId: { type: mongoose.Schema.Types.ObjectId, ref: "StudentRegistration", required: true, index: true },
  tutorId: { type: mongoose.Schema.Types.ObjectId, ref: "TeacherRegistration", required: true, index: true },
  subjects: [{ type: String, trim: true, maxlength: 60 }],
  tuitionMode: { type: String, required: true, enum: ["Home Tuition", "Tutor's Center", "Online"] },
  status: { type: String, required: true, enum: ASSIGNMENT_STATUSES, default: "tutor_assigned", index: true },
  active: { type: Boolean, default: true },
  demoScheduledAt: { type: Date, default: null },
  tuitionStartedAt: { type: Date, default: null },
  agreedFee: { type: Number, min: 0, default: null },
  tutorFee: { type: Number, min: 0, default: null },
  feeCycle: { type: String, enum: ["hourly", "monthly"], default: "monthly" },
  tutorCommission: { type: Number, min: 0, default: null },
  commissionCycle: { type: String, enum: ["one_time", "monthly"], default: "one_time" },
  commissionNotes: { type: String, trim: true, maxlength: 500 },
  effectiveFrom: { type: Date, default: Date.now },
  endedAt: { type: Date, default: null },
  endReason: { type: String, trim: true, maxlength: 500 },
  previousAssignmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment", default: null },
  notes: { type: String, trim: true, maxlength: 1000 },
  assignedBy: { type: String, required: true, trim: true },
  history: { type: [assignmentHistorySchema], default: [] },
}, { timestamps: true });

assignmentSchema.index({ studentEnquiryId: 1, status: 1 });
assignmentSchema.index({ studentEnquiryId: 1, active: 1 }, { unique: true, partialFilterExpression: { active: true } });
assignmentSchema.index({ tutorId: 1, status: 1 });
assignmentSchema.index({ createdAt: -1 });

export const Assignment = mongoose.model("Assignment", assignmentSchema);
