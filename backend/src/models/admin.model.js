import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { env } from "../config/env.js";

const adminSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, default: "admin" },
  },
  { timestamps: true }
);

const Admin = mongoose.models.Admin || mongoose.model("Admin", adminSchema);

export const authenticateAdmin = async (username, password) => {
  if (mongoose.connection.readyState === 1) {
    const admin = await Admin.findOne({ username }).lean();

    if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
      return null;
    }

    return { username: admin.username, role: admin.role };
  }

  if (!env.adminPassword && !env.adminPasswordHash) {
    const error = new Error("Admin credentials are not configured.");
    error.status = 503;
    throw error;
  }

  const usernameMatches = username === env.adminUsername;
  const passwordMatches = env.adminPasswordHash
    ? await bcrypt.compare(password, env.adminPasswordHash)
    : password === env.adminPassword;

  if (!usernameMatches || !passwordMatches) return null;

  return { username: env.adminUsername, role: "admin" };
};

export const seedAdmin = async () => {
  if (mongoose.connection.readyState !== 1) return;
  if (!env.adminPassword && !env.adminPasswordHash) return;

  const passwordHash =
    env.adminPasswordHash || (await bcrypt.hash(env.adminPassword, 12));

  await Admin.updateOne(
    { username: env.adminUsername },
    { $setOnInsert: { username: env.adminUsername, passwordHash, role: "admin" } },
    { upsert: true }
  );
};

export const changeAdminPassword = async (username, currentPassword, newPassword) => {
  if (mongoose.connection.readyState !== 1) {
    const error = new Error("Database is unavailable.");
    error.status = 503;
    throw error;
  }

  const admin = await Admin.findOne({ username });

  if (!admin || !(await bcrypt.compare(currentPassword, admin.passwordHash))) {
    return false;
  }

  admin.passwordHash = await bcrypt.hash(newPassword, 12);
  await admin.save();
  return true;
};

export const resetAdminPassword = async (username, newPassword) => {
  if (mongoose.connection.readyState !== 1) {
    const error = new Error("Database is unavailable.");
    error.status = 503;
    throw error;
  }

  const admin = await Admin.findOne({ username });
  if (!admin) return false;

  admin.passwordHash = await bcrypt.hash(newPassword, 12);
  await admin.save();
  return true;
};
