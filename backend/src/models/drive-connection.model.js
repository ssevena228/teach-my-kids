import { query } from "../config/db.js";
import { newId } from "../utils/database.js";

const mapConnection = (row) => row && ({
  _id: row.id, key: row.connection_key, email: row.email,
  encryptedRefreshToken: row.encrypted_refresh_token, connectedBy: row.connected_by,
  connectedAt: row.connected_at, createdAt: row.created_at, updatedAt: row.updated_at,
});

export const findDriveConnection = async () => mapConnection((await query("SELECT * FROM drive_connections WHERE connection_key = 'google-drive' LIMIT 1"))[0]);

export const saveDriveConnection = async ({ email, encryptedRefreshToken, connectedBy, connectedAt }) => {
  await query(`INSERT INTO drive_connections (id, connection_key, email, encrypted_refresh_token, connected_by, connected_at)
    VALUES (?, 'google-drive', ?, ?, ?, ?) ON DUPLICATE KEY UPDATE email = VALUES(email), encrypted_refresh_token = VALUES(encrypted_refresh_token), connected_by = VALUES(connected_by), connected_at = VALUES(connected_at)`,
  [newId(), email, encryptedRefreshToken, connectedBy, connectedAt]);
  return findDriveConnection();
};

export const deleteDriveConnection = async () => query("DELETE FROM drive_connections WHERE connection_key = 'google-drive'");
