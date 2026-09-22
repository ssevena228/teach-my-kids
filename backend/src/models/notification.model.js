import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  type: { type: String, enum: ["student_registration", "tutor_registration", "homepage_enquiry", "system"], required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 300 },
  link: { type: String, trim: true, maxlength: 240, default: "/admin" },
  entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
  readBy: [{ type: String, trim: true, maxlength: 80 }],
}, { timestamps: true });

notificationSchema.index({ createdAt: -1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
notificationSchema.index({ readBy: 1, createdAt: -1 });

export const Notification = mongoose.model("Notification", notificationSchema);
