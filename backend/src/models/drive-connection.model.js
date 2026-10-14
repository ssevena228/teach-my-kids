import mongoose from "mongoose";

const driveConnectionSchema = new mongoose.Schema({
  key: { type: String, default: "google-drive", unique: true, immutable: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  encryptedRefreshToken: { type: String, required: true },
  connectedBy: { type: String, required: true, trim: true },
  connectedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export const DriveConnection = mongoose.model("DriveConnection", driveConnectionSchema);
