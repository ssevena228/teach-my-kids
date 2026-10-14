import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { DriveConnection } from "../models/drive-connection.model.js";
import { SiteSettings, DEFAULT_SITE_SETTINGS } from "../models/site-settings.model.js";
import { featuredImageDirectory, logoDirectory, resumeDirectory } from "../config/paths.js";

const folderMimeType = "application/vnd.google-apps.folder";
// drive.file is production-friendly least privilege: the app can only manage
// files and folders it created, rather than every file in the admin's Drive.
const driveScope = "https://www.googleapis.com/auth/drive.file";
let accessTokenCache = null;
const tokenKey = () => crypto.createHash("sha256").update(env.googleTokenEncryptionKey || env.jwtSecret).digest();
const escapeDriveQuery = (value) => String(value).replace(/\\/g, "\\\\").replace(/'/g, "\\'");

const encrypt = (value) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", tokenKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
};

const decrypt = (value) => {
  const [iv, tag, encrypted] = String(value).split(".").map((part) => Buffer.from(part, "base64url"));
  const decipher = crypto.createDecipheriv("aes-256-gcm", tokenKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
};

const googleRequest = async (url, options = {}) => {
  const response = await fetch(url, { ...options, signal: options.signal || AbortSignal.timeout(15_000) });
  if (response.ok) return response;
  let googleError = {};
  try { googleError = JSON.parse(await response.text()); } catch { /* Google returned no JSON body. */ }
  const reason = googleError.error?.errors?.[0]?.reason || googleError.error;
  const permissionMissing = response.status === 403 && reason === "insufficientPermissions";
  const authorizationInvalid = response.status === 401 || (response.status === 400 && ["invalid_grant", "invalid_client"].includes(reason));
  const message = permissionMissing
    ? "Google Drive permission is missing. Disconnect Drive in Settings, reconnect it, and approve the requested Drive access."
    : authorizationInvalid
      ? "Google Drive authorization has expired or is invalid. Disconnect and reconnect Drive in Settings."
      : response.status === 404
        ? "The requested Google Drive file was not found."
        : `Google Drive request failed (${response.status}).`;
  const error = new Error(message);
  error.status = permissionMissing || authorizationInvalid ? 409 : response.status === 404 ? 404 : 502;
  throw error;
};

const refreshAccessToken = async (connection) => {
  const connectionKey = String(connection._id || connection.email);
  if (accessTokenCache?.connectionKey === connectionKey && accessTokenCache.expiresAt > Date.now() + 30_000) return accessTokenCache.token;
  const response = await googleRequest("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.googleClientId, client_secret: env.googleClientSecret, refresh_token: decrypt(connection.encryptedRefreshToken), grant_type: "refresh_token" }),
  });
  const tokens = await response.json();
  accessTokenCache = { token: tokens.access_token, connectionKey, expiresAt: Date.now() + Math.max(60, Number(tokens.expires_in) || 3600) * 1000 };
  return accessTokenCache.token;
};

const driveJson = async (accessToken, url, options = {}) => {
  const response = await googleRequest(url, { ...options, headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", ...(options.headers || {}) } });
  return response.json();
};

const findFolder = async (accessToken, name, parentId) => {
  const query = [`name = '${escapeDriveQuery(name)}'`, `mimeType = '${folderMimeType}'`, "trashed = false", `'${escapeDriveQuery(parentId)}' in parents`].join(" and ");
  const params = new URLSearchParams({ q: query, fields: "files(id,name)", pageSize: "10", orderBy: "createdTime" });
  const data = await driveJson(accessToken, `https://www.googleapis.com/drive/v3/files?${params}`);
  return data.files?.[0]?.id || null;
};

const ensureFolder = async (accessToken, name, parentId) => {
  const existing = await findFolder(accessToken, name, parentId);
  if (existing) return existing;
  const folder = await driveJson(accessToken, "https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", body: JSON.stringify({ name, mimeType: folderMimeType, parents: [parentId] }) });
  return folder.id;
};

const ensureDriveFolderStructure = async (accessToken) => {
  const settings = await SiteSettings.findOne({ key: "contact" }).select("brandName").lean();
  const brandName = settings?.brandName?.trim() || DEFAULT_SITE_SETTINGS.brandName;
  const rootId = await ensureFolder(accessToken, brandName, "root");
  const [teacherId, studentId, siteId] = await Promise.all([
    ensureFolder(accessToken, "teacher", rootId),
    ensureFolder(accessToken, "student", rootId),
    ensureFolder(accessToken, "site", rootId),
  ]);
  const [teacherCvId, teacherImageId, studentImageId, siteImageId] = await Promise.all([
    ensureFolder(accessToken, "CV", teacherId),
    ensureFolder(accessToken, "image", teacherId),
    ensureFolder(accessToken, "image", studentId),
    ensureFolder(accessToken, "image", siteId),
  ]);
  return {
    "teacher-cv": teacherCvId,
    "teacher-image": teacherImageId,
    "student-image": studentImageId,
    "site-image": siteImageId,
    // Keep old category names working for any caller not yet migrated.
    resume: teacherCvId,
    image: teacherImageId,
    logo: siteImageId,
  };
};

const activeConnection = () => DriveConnection.findOne({ key: "google-drive" }).lean();
export const isGoogleDriveConfigured = () => Boolean(env.googleClientId && env.googleClientSecret && env.googleRedirectUri);

export const getDriveStatus = async () => {
  const connection = await activeConnection();
  return { configured: isGoogleDriveConfigured(), connected: Boolean(connection), email: connection?.email || "", connectedAt: connection?.connectedAt || null };
};

export const ensureConnectedDriveFolders = async () => {
  const connection = await activeConnection();
  if (!connection) {
    const error = new Error("Google Drive is not connected.");
    error.status = 503;
    throw error;
  }
  const accessToken = await refreshAccessToken(connection);
  return ensureDriveFolderStructure(accessToken);
};

export const createDriveAuthorizationUrl = (username) => {
  if (!isGoogleDriveConfigured()) { const error = new Error("Google Drive OAuth is not configured on the server."); error.status = 503; throw error; }
  const state = jwt.sign({ purpose: "google-drive-connect", username }, env.jwtSecret, { expiresIn: "10m", issuer: env.jwtIssuer, audience: env.jwtAudience });
  const params = new URLSearchParams({ client_id: env.googleClientId, redirect_uri: env.googleRedirectUri, response_type: "code", access_type: "offline", prompt: "consent select_account", scope: `${driveScope} openid email`, state });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
};

export const completeDriveAuthorization = async ({ code, state, username }) => {
  const payload = jwt.verify(state, env.jwtSecret, { issuer: env.jwtIssuer, audience: env.jwtAudience });
  if (payload.purpose !== "google-drive-connect" || !payload.username || payload.username !== username) throw new Error("Invalid Google Drive connection request.");
  const tokenResponse = await googleRequest("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: env.googleClientId, client_secret: env.googleClientSecret, redirect_uri: env.googleRedirectUri, grant_type: "authorization_code" }),
  });
  const tokens = await tokenResponse.json();
  if (!tokens.refresh_token) throw new Error("Google did not provide long-term Drive access. Please reconnect and approve access.");
  const userResponse = await googleRequest("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: `Bearer ${tokens.access_token}` } });
  const user = await userResponse.json();
  await ensureDriveFolderStructure(tokens.access_token);
  await DriveConnection.findOneAndUpdate({ key: "google-drive" }, { $set: { email: user.email, encryptedRefreshToken: encrypt(tokens.refresh_token), connectedBy: payload.username, connectedAt: new Date() }, $setOnInsert: { key: "google-drive" } }, { upsert: true, new: true, runValidators: true });
  accessTokenCache = null;
  return user.email;
};

export const disconnectDrive = async () => {
  const connection = await activeConnection();
  if (connection) {
    const token = decrypt(connection.encryptedRefreshToken);
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: "POST", signal: AbortSignal.timeout(15_000) }).catch(() => {});
    await DriveConnection.deleteOne({ key: "google-drive" });
    accessTokenCache = null;
  }
};

const uploadToDrive = async (file, category) => {
  const connection = await activeConnection();
  if (!connection) return null;
  const accessToken = await refreshAccessToken(connection);
  const folders = await ensureDriveFolderStructure(accessToken);
  const folderId = folders[category];
  if (!folderId) throw new Error(`Unsupported upload category: ${category}`);
  const boundary = `growwing-${crypto.randomUUID()}`;
  const metadata = JSON.stringify({ name: file.originalname, parents: [folderId] });
  const body = Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${file.mimetype}\r\n\r\n`), file.buffer, Buffer.from(`\r\n--${boundary}--`)]);
  const response = await googleRequest("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", { method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": `multipart/related; boundary=${boundary}` }, body });
  const uploaded = await response.json();
  return { provider: "google_drive", fileId: uploaded.id, storedName: uploaded.id, url: `/api/drive-media/${uploaded.id}` };
};

const isResumeCategory = (category) => ["resume", "teacher-cv"].includes(category);
const isLogoCategory = (category) => ["logo", "site-image"].includes(category);
const localDirectory = (category) => isResumeCategory(category) ? resumeDirectory : isLogoCategory(category) ? logoDirectory : featuredImageDirectory;
const localUrlFolder = (category) => isResumeCategory(category) ? "resumes" : isLogoCategory(category) ? "logos" : "featured";
export const storeUploadedFile = async (file, category) => {
  if (!file) return null;
  if (file.buffer) {
    const driveFile = await uploadToDrive(file, category);
    if (driveFile) return driveFile;
    const extension = path.extname(file.originalname).toLowerCase();
    const storedName = `${Date.now()}-${crypto.randomUUID()}${extension}`;
    await fs.writeFile(path.join(localDirectory(category), storedName), file.buffer);
    return { provider: "local", storedName, fileId: "", url: `/uploads/${localUrlFolder(category)}/${storedName}` };
  }
  const storedName = file.filename;
  return { provider: "local", storedName, fileId: "", url: `/uploads/${localUrlFolder(category)}/${storedName}` };
};

export const deleteStoredFile = async ({ provider, fileId, url, storedName, category }) => {
  if (provider === "google_drive" || fileId || url?.startsWith("/api/drive-media/")) {
    try {
      const id = fileId || url?.split("/").pop();
      const connection = await activeConnection();
      if (!connection || !id) return;
      const accessToken = await refreshAccessToken(connection);
      await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}`, { method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(15_000) });
    } catch (error) {
      console.error("Unable to remove Google Drive file:", error.message);
    }
    return;
  }
  if (!storedName && url) storedName = path.basename(url);
  if (storedName) await fs.unlink(path.join(localDirectory(category), path.basename(storedName))).catch(() => {});
};

export const getDriveFile = async (fileId, { imagesOnly = false } = {}) => {
  const connection = await activeConnection();
  if (!connection) { const error = new Error("Google Drive is not connected."); error.status = 503; throw error; }
  const accessToken = await refreshAccessToken(connection);
  const metadata = await driveJson(accessToken, `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=name,mimeType,size`);
  if (imagesOnly && !String(metadata.mimeType || "").startsWith("image/")) {
    const error = new Error("Image not found.");
    error.status = 404;
    throw error;
  }
  const response = await googleRequest(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, { headers: { Authorization: `Bearer ${accessToken}` } });
  return { metadata, stream: Readable.fromWeb(response.body) };
};
