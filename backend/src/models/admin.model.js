import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { isDatabaseReady, query } from "../config/db.js";
import { newId } from "../utils/database.js";

export const authenticateAdmin = async (username, password) => {
  if (isDatabaseReady()) {
    const [admin] = await query("SELECT username, password_hash, role, token_version FROM admins WHERE username = ? LIMIT 1", [username]);
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) return null;
    return { username: admin.username, role: admin.role, tokenVersion: admin.token_version };
  }
  if (env.nodeEnv === "production") { const error = new Error("Database is unavailable."); error.status = 503; throw error; }
  if (!env.adminPassword && !env.adminPasswordHash) {
    const error = new Error("Admin credentials are not configured."); error.status = 503; throw error;
  }
  const matches = username === env.adminUsername && (env.adminPasswordHash
    ? await bcrypt.compare(password, env.adminPasswordHash) : password === env.adminPassword);
  return matches ? { username: env.adminUsername, role: "admin", tokenVersion: developmentVersion() } : null;
};

export const seedAdmin = async () => {
  if (!isDatabaseReady() || (!env.adminPassword && !env.adminPasswordHash)) return;
  const passwordHash = env.adminPasswordHash || await bcrypt.hash(env.adminPassword, 12);
  await query("INSERT IGNORE INTO admins (id, username, password_hash, role) VALUES (?, ?, ?, 'admin')", [newId(), env.adminUsername, passwordHash]);
};

export const changeAdminPassword = async (username, currentPassword, newPassword) => {
  if (!isDatabaseReady()) { const error = new Error("Database is unavailable."); error.status = 503; throw error; }
  const [admin] = await query("SELECT password_hash FROM admins WHERE username = ? LIMIT 1", [username]);
  if (!admin || !(await bcrypt.compare(currentPassword, admin.password_hash))) return false;
  const result = await query("UPDATE admins SET password_hash = ?, token_version = token_version + 1 WHERE username = ? AND password_hash = ?", [await bcrypt.hash(newPassword, 12), username, admin.password_hash]);
  return result.affectedRows > 0;
};

export const resetAdminPassword = async (username, newPassword) => {
  if (!isDatabaseReady()) { const error = new Error("Database is unavailable."); error.status = 503; throw error; }
  const result = await query("UPDATE admins SET password_hash = ?, token_version = token_version + 1 WHERE username = ?", [await bcrypt.hash(newPassword, 12), username]);
  return result.affectedRows > 0;
};

const developmentVersion = () => createHash("sha256").update(env.adminPasswordHash || env.adminPassword || "").digest("hex");
export const getAdminSessionVersion = async (username) => {
  if (isDatabaseReady()) return (await query("SELECT token_version FROM admins WHERE username=? LIMIT 1", [username]))[0]?.token_version;
  if (env.nodeEnv === "production") { const error = new Error("Database is unavailable."); error.status = 503; throw error; }
  return username === env.adminUsername && (env.adminPassword || env.adminPasswordHash) ? developmentVersion() : undefined;
};
