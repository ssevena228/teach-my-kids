import { ensureTeacherSuspensionAllowed } from "./teacher-assignment-guard.model.js";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { query, withTransaction } from "../config/db.js";
import { newId } from "../utils/database.js";

export const PORTAL_ACCESS_STATUSES = ["pending_setup", "active", "suspended", "revoked"];
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const publicCode = (role) => `${role === "teacher" ? "TMK-T" : "TMK-S"}-${Array.from(crypto.randomBytes(6), (byte) => alphabet[byte % alphabet.length]).join("")}`;
const tokenHash = (token) => crypto.createHash("sha256").update(token).digest("hex");
const mapAccount = (row) => row && ({
  _id: row.id, loginId: row.login_id, role: row.role, studentId: row.student_id,
  teacherId: row.teacher_id, emailLogin: row.email_login, accessStatus: row.access_status,
  activationExpiresAt: row.activation_expires_at, approvedBy: row.approved_by,
  approvedAt: row.approved_at, lastLoginAt: row.last_login_at, createdAt: row.created_at, updatedAt: row.updated_at,
});

export const findPortalAccountForProfile = async (role, profileId) => mapAccount((await query(
  `SELECT * FROM portal_accounts WHERE ${role === "teacher" ? "teacher_id" : "student_id"}=? LIMIT 1`, [profileId],
))[0]);

export const listPortalAccountsForProfiles = async (role, profileIds) => {
  if (!profileIds.length) return [];
  const column = role === "teacher" ? "teacher_id" : "student_id";
  const placeholders = profileIds.map(() => "?").join(",");
  return (await query(`SELECT * FROM portal_accounts WHERE ${column} IN (${placeholders})`, profileIds)).map(mapAccount);
};

// Check both profiles and reserved login emails, including archived accounts.
export const assertTeacherEmailAvailable = async (connection, email, profileId) => {
  const normalized = String(email).trim().toLowerCase();
  const [rows] = await connection.execute(`SELECT tr.deleted_at FROM teacher_registrations tr
    LEFT JOIN portal_accounts pa ON pa.teacher_id=tr.id
    WHERE tr.id<>? AND (LOWER(TRIM(tr.email))=? OR pa.email_login=?)
    ORDER BY tr.deleted_at IS NULL DESC LIMIT 1`, [profileId, normalized, normalized]);
  if (rows.length) {
    const archived = Boolean(rows[0].deleted_at);
    const error = new Error(archived
      ? "An archived teacher uses this email. Open Teachers → Archived and restore the original profile."
      : "This email already belongs to a current teacher. Open the existing profile instead.");
    error.status = 409;
    throw error;
  }
};

// Use the caller's transaction so verification/assignment and ID creation commit together.
// The profile row serializes concurrent ID creation and invitation requests.
export const ensurePortalAccount = async ({ role, profileId, approvedBy }, connection) => {
  if (!["teacher", "student"].includes(role)) throw new Error("Invalid portal role.");
  if (!connection) return withTransaction((transaction) => ensurePortalAccount({ role, profileId, approvedBy }, transaction));
  const table = role === "teacher" ? "teacher_registrations" : "student_registrations";
  const fields = role === "teacher" ? "id,email,verification_status,deleted_at" : "id,email,deleted_at";
  const [profiles] = await connection.execute(`SELECT ${fields} FROM ${table} WHERE id=? FOR UPDATE`, [profileId]);
  const profile = profiles[0];
  if (!profile || profile.deleted_at) { const error = new Error(`${role === "teacher" ? "Teacher" : "Student"} profile not found.`); error.status = 404; throw error; }
  if (role === "teacher" && profile.verification_status !== "verified") { const error = new Error("Verify the teacher before enabling portal access."); error.status = 409; throw error; }
  const profileColumn = role === "teacher" ? "teacher_id" : "student_id";
  const [existingRows] = await connection.execute(`SELECT * FROM portal_accounts WHERE ${profileColumn}=? FOR UPDATE`, [profileId]);
  if (role === "teacher") await assertTeacherEmailAvailable(connection, profile.email, profileId);
  if (existingRows.length) {
    if (role === "teacher") await connection.execute("UPDATE portal_accounts SET email_login=? WHERE id=?", [String(profile.email).trim().toLowerCase(), existingRows[0].id]);
    return mapAccount(existingRows[0]);
  }

  const id = newId();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const loginId = publicCode(role);
    try {
      // Reserving an ID never creates credentials or an activation token.
      await connection.execute(`INSERT INTO portal_accounts (id,login_id,role,student_id,teacher_id,email_login,access_status,approved_by) VALUES (?,?,?,?,?,?,'pending_setup',?)`, [id,loginId,role,role === "student" ? profileId : null,role === "teacher" ? profileId : null,role === "teacher" ? String(profile.email).toLowerCase() : null,approvedBy]);
      return mapAccount({ id, login_id: loginId, role, student_id: role === "student" ? profileId : null, teacher_id: role === "teacher" ? profileId : null, access_status: "pending_setup", approved_by: approvedBy, activation_expires_at: null });
    } catch (error) {
      // Retry only random public-code collisions; other unique constraints are real errors.
      if (error.code !== "ER_DUP_ENTRY" || !String(error.message).includes("uq_portal_login_id")) throw error;
    }
  }
  throw new Error("Unable to generate a unique portal ID.");
};

export const createPortalInvitation = async ({ role, profileId, approvedBy }) => withTransaction(async (connection) => {
  const account = await ensurePortalAccount({ role, profileId, approvedBy }, connection);
  if (["suspended", "revoked"].includes(account.accessStatus)) {
    const error = new Error("Restore the restricted account before creating a new activation link."); error.status = 409; throw error;
  }
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await connection.execute("UPDATE portal_accounts SET activation_token_hash=?,activation_expires_at=?,access_status=IF(password_hash IS NULL,'pending_setup',access_status),token_version=token_version+1,approved_by=?,approved_at=CURRENT_TIMESTAMP(3) WHERE id=?", [tokenHash(token), expiresAt, approvedBy, account._id]);
  return { account: { ...account, activationExpiresAt: expiresAt, approvedBy }, token };
});

export const activatePortalAccount = async (token, password) => {
  const hash = tokenHash(token);
  return withTransaction(async (connection) => {
    const [rows] = await connection.execute("SELECT * FROM portal_accounts WHERE activation_token_hash=? FOR UPDATE", [hash]);
    const account = rows[0];
    if (!account || !account.activation_expires_at || new Date(account.activation_expires_at) <= new Date() || account.access_status === "revoked") return null;
    await connection.execute("UPDATE portal_accounts SET password_hash=?,access_status='active',activation_token_hash=NULL,activation_expires_at=NULL,token_version=token_version+1 WHERE id=?", [await bcrypt.hash(password, 12), account.id]);
    return mapAccount({ ...account, access_status: "active", activation_expires_at: null });
  });
};

export const authenticatePortalAccount = async (identifier, password, expectedRole = null) => {
  const rows = await query(`SELECT pa.*,sr.full_name student_name,sr.deleted_at student_deleted,tr.full_name teacher_name,tr.verification_status,tr.deleted_at teacher_deleted
    FROM portal_accounts pa LEFT JOIN student_registrations sr ON sr.id=pa.student_id LEFT JOIN teacher_registrations tr ON tr.id=pa.teacher_id
    WHERE (pa.login_id=? OR (pa.role='teacher' AND pa.email_login=?)) ${expectedRole ? "AND pa.role=?" : ""} LIMIT 1`, expectedRole ? [identifier.toUpperCase(), identifier.toLowerCase(), expectedRole] : [identifier.toUpperCase(), identifier.toLowerCase()]);
  const row = rows[0];
  if (!row?.password_hash || !(await bcrypt.compare(password, row.password_hash))) return null;
  if (row.access_status !== "active" || row.student_deleted || row.teacher_deleted || (row.role === "teacher" && !["verified", "rejected"].includes(row.verification_status))) return { denied: true };
  await query("UPDATE portal_accounts SET last_login_at=CURRENT_TIMESTAMP(3) WHERE id=?", [row.id]);
  return { id: row.id, loginId: row.login_id, role: row.role, name: row.student_name || row.teacher_name, tokenVersion: row.token_version };
};

export const findActivePortalSession = async (id, tokenVersion) => {
  const row = (await query(`SELECT pa.*,sr.full_name student_name,sr.deleted_at student_deleted,tr.full_name teacher_name,tr.verification_status,tr.deleted_at teacher_deleted
    FROM portal_accounts pa LEFT JOIN student_registrations sr ON sr.id=pa.student_id LEFT JOIN teacher_registrations tr ON tr.id=pa.teacher_id WHERE pa.id=? LIMIT 1`, [id]))[0];
  if (!row || row.token_version !== tokenVersion || row.access_status !== "active" || row.student_deleted || row.teacher_deleted || (row.role === "teacher" && !["verified", "rejected"].includes(row.verification_status))) return null;
  return { id: row.id, loginId: row.login_id, role: row.role, name: row.student_name || row.teacher_name, studentId: row.student_id, teacherId: row.teacher_id, tokenVersion: row.token_version };
};

export const updatePortalAccess = async (role, profileId, status) => {
  if (role === "teacher" && ["suspended", "revoked"].includes(status)) {
    return withTransaction(async (connection) => {
      const [profiles] = await connection.execute("SELECT id FROM teacher_registrations WHERE id=? AND deleted_at IS NULL FOR UPDATE", [profileId]);
      if (!profiles.length) return null;
      await ensureTeacherSuspensionAllowed(connection, profileId, status);
      await connection.execute("UPDATE portal_accounts SET access_status=?,token_version=token_version+1 WHERE teacher_id=?", [status, profileId]);
      const [accounts] = await connection.execute("SELECT * FROM portal_accounts WHERE teacher_id=?", [profileId]);
      return mapAccount(accounts[0]);
    });
  }
  const column = role === "teacher" ? "teacher_id" : "student_id";
  const result = await query("UPDATE portal_accounts SET access_status=?,token_version=token_version+1 WHERE " + column + "=?", [status, profileId]);
  return result.affectedRows ? findPortalAccountForProfile(role, profileId) : null;
};

export const changePortalPassword = async (accountId, currentPassword, nextPassword) => {
  const row = (await query("SELECT password_hash FROM portal_accounts WHERE id=? LIMIT 1", [accountId]))[0];
  if (!row?.password_hash || !(await bcrypt.compare(currentPassword, row.password_hash))) return false;
  await query("UPDATE portal_accounts SET password_hash=?,token_version=token_version+1 WHERE id=?", [await bcrypt.hash(nextPassword, 12), accountId]);
  return true;
};
