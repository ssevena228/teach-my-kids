import { query } from "../config/db.js";
import { newId } from "../utils/database.js";

const mapNotification = (row) => row && ({
  _id: row.id, type: row.type, title: row.title, message: row.message,
  link: row.link, entityId: row.entity_id, createdAt: row.created_at, updatedAt: row.updated_at,
});

export const createNotification = async (payload) => {
  const id = newId();
  await query("INSERT INTO notifications (id, type, title, message, link, entity_id) VALUES (?, ?, ?, ?, ?, ?)",
    [id, payload.type, payload.title, payload.message, payload.link || "/admin", payload.entityId || null]);
  return mapNotification((await query("SELECT * FROM notifications WHERE id = ?", [id]))[0]);
};

export const listNotificationsFor = async (username, limit = 30) => {
  const rows = await query(`SELECT n.*, (nr.username IS NOT NULL) AS is_read FROM notifications n
    LEFT JOIN notification_reads nr ON nr.notification_id = n.id AND nr.username = ?
    ORDER BY n.created_at DESC LIMIT ?`, [username, Number(limit)]);
  return rows.map((row) => ({ ...mapNotification(row), read: Boolean(row.is_read) }));
};

export const countUnreadNotifications = async (username) => Number((await query(`SELECT COUNT(*) AS count FROM notifications n
  LEFT JOIN notification_reads nr ON nr.notification_id = n.id AND nr.username = ? WHERE nr.notification_id IS NULL`, [username]))[0].count);

export const markNotificationReadById = async (id, username) => {
  const exists = (await query("SELECT id FROM notifications WHERE id = ?", [id]))[0];
  if (!exists) return false;
  await query("INSERT IGNORE INTO notification_reads (notification_id, username) VALUES (?, ?)", [id, username]);
  return true;
};

export const markAllNotificationsReadFor = async (username) => query(`INSERT IGNORE INTO notification_reads (notification_id, username)
  SELECT id, ? FROM notifications`, [username]);

export const cleanupExpiredNotifications = async () => query("DELETE FROM notifications WHERE created_at < UTC_TIMESTAMP(3) - INTERVAL 90 DAY");
