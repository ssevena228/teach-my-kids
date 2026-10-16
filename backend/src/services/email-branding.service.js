import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { isDatabaseReady } from "../config/db.js";
import { logoDirectory } from "../config/paths.js";
import { getSiteSettingsRecord } from "../models/site-settings.model.js";
import { getDriveFile } from "./google-drive.service.js";

const maxLogoBytes = 5 * 1024 * 1024;
const logoTypes = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };
const loadLogo = async (url) => {
  if (url?.startsWith("/uploads/logos/")) {
    const filename = path.basename(url);
    const contentType = logoTypes[path.extname(filename).toLowerCase()];
    if (!contentType) return null;
    const file = path.join(logoDirectory, filename);
    if ((await stat(file)).size > maxLogoBytes) return null;
    return { content: await readFile(file), contentType };
  }
  if (url?.startsWith("/api/drive-media/")) {
    const fileId = url.split("/").pop();
    if (!/^[A-Za-z0-9_-]{10,200}$/.test(fileId)) return null;
    const { metadata, stream } = await getDriveFile(fileId, { imagesOnly: true });
    if (!Object.values(logoTypes).includes(metadata.mimeType) || Number(metadata.size) > maxLogoBytes) { stream.destroy(); return null; }
    const chunks = []; let length = 0;
    for await (const chunk of stream) {
      length += chunk.length;
      if (length > maxLogoBytes) { stream.destroy(); return null; }
      chunks.push(chunk);
    }
    return { content: Buffer.concat(chunks), contentType: metadata.mimeType };
  }
  return null;
};

export const getEmailBranding = async () => {
  if (!isDatabaseReady()) return {};
  const settings = await getSiteSettingsRecord();
  let logo;
  // An unavailable image must not prevent password setup emails.
  try { logo = await loadLogo(settings?.logoUrl); } catch { logo = null; }
  return { brandName: settings?.brandName || "", logo };
};
