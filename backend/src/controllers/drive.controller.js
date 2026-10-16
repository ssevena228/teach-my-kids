import { createDriveAuthorizationUrl, completeDriveAuthorization, disconnectDrive, getDriveFile, getDriveStatus } from "../services/google-drive.service.js";
import { env } from "../config/env.js";
import { isDatabaseReady } from "../config/db.js";

export const driveStatus = async (req, res, next) => {
  void req;
  if (!isDatabaseReady()) return res.status(503).json({ success: false, message: "Database is unavailable." });
  try { return res.json({ success: true, ...(await getDriveStatus()) }); } catch (error) { return next(error); }
};
export const driveConnectUrl = (req, res, next) => {
  try { return res.json({ success: true, url: createDriveAuthorizationUrl(req.user.username) }); } catch (error) { return next(error); }
};
export const driveCallback = async (req, res) => {
  const settingsUrl = `${env.clientOrigins[0]}/admin/settings`;
  try {
    if (!req.query.code || !req.query.state || req.query.error) throw new Error(req.query.error_description || "Google authorization was cancelled.");
    await completeDriveAuthorization({ code: req.query.code, state: req.query.state, username: req.user.username });
    return res.redirect(`${settingsUrl}?drive=connected`);
  } catch (error) { return res.redirect(`${settingsUrl}?drive=error&message=${encodeURIComponent(error.message)}`); }
};
export const driveDisconnect = async (req, res, next) => {
  void req;
  try { await disconnectDrive(); return res.json({ success: true, message: "Google Drive disconnected." }); } catch (error) { return next(error); }
};
export const streamDriveMedia = async (req, res, next) => {
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(req.params.fileId)) return res.status(400).json({ success: false, message: "Invalid Drive file." });
  try {
    const { metadata, stream } = await getDriveFile(req.params.fileId, { imagesOnly: true });
    res.setHeader("Content-Type", metadata.mimeType || "application/octet-stream");
    if (metadata.size) res.setHeader("Content-Length", metadata.size);
    res.setHeader("Cache-Control", "public, max-age=3600");
    stream.on("error", next);
    return stream.pipe(res);
  } catch (error) { return next(error); }
};
