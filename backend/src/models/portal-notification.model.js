import { query } from "../config/db.js";
import { newId } from "../utils/database.js";

const mapNotification = (row) => row && ({
  _id: row.id, recipientAccountId: row.recipient_account_id, type: row.type,
  title: row.title, message: row.message, link: row.link, entityId: row.entity_id,
  read: Boolean(row.read_at), readAt: row.read_at, createdAt: row.created_at, updatedAt: row.updated_at,
});

export const createPortalNotificationForProfile = async (role, profileId, payload) => {
  const id = newId();
  const profileColumn = role === "teacher" ? "teacher_id" : "student_id";
  const result = await query(`INSERT INTO portal_notifications (id,recipient_account_id,type,title,message,link,entity_id)
    SELECT ?,id,?,?,?,?,? FROM portal_accounts WHERE ${profileColumn}=? AND access_status IN ('pending_setup','active','suspended') LIMIT 1`,
  [id, payload.type, payload.title, payload.message, payload.link || "/portal/dashboard", payload.entityId || null, profileId]);
  if (!result.affectedRows) return null;
  return mapNotification((await query("SELECT * FROM portal_notifications WHERE id=?", [id]))[0]);
};

export const listPortalNotificationsFor = async (accountId, limit = 30) => (await query(
  "SELECT * FROM portal_notifications WHERE recipient_account_id=? ORDER BY created_at DESC LIMIT ?", [accountId, Number(limit)],
)).map(mapNotification);

export const countUnreadPortalNotifications = async (accountId) => Number((await query(
  "SELECT COUNT(*) count FROM portal_notifications WHERE recipient_account_id=? AND read_at IS NULL", [accountId],
))[0].count);

export const markPortalNotificationReadById = async (id, accountId) => (await query(
  "UPDATE portal_notifications SET read_at=COALESCE(read_at,CURRENT_TIMESTAMP(3)) WHERE id=? AND recipient_account_id=?", [id, accountId],
)).affectedRows > 0;

export const markAllPortalNotificationsReadFor = async (accountId) => query(
  "UPDATE portal_notifications SET read_at=CURRENT_TIMESTAMP(3) WHERE recipient_account_id=? AND read_at IS NULL", [accountId],
);

export const cleanupExpiredPortalNotifications = async () => query("DELETE FROM portal_notifications WHERE created_at < UTC_TIMESTAMP(3) - INTERVAL 90 DAY");
