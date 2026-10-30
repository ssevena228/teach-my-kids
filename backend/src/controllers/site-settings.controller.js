import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_SITE_SETTINGS, getSiteSettingsRecord, saveSiteSettings } from "../models/site-settings.model.js";
import { isDatabaseReady } from "../config/db.js";
import { logoDirectory } from "../config/paths.js";
import { deleteStoredFile, storeUploadedFile } from "../services/google-drive.service.js";
import { getOrSetCache, invalidateCache } from "../services/cache.service.js";
import { PUBLIC_CACHE_KEYS, PUBLIC_CACHE_TTL_SECONDS } from "../services/public-cache.js";

const logoUrlFor = (file) => `/uploads/logos/${file.filename}`;
const removeLogoFile = async (logoUrl) => {
  if (logoUrl?.startsWith("/api/drive-media/")) return deleteStoredFile({ url: logoUrl, category: "site-image" });
  if (!logoUrl?.startsWith("/uploads/logos/")) return;
  await fs.unlink(path.join(logoDirectory, path.basename(logoUrl))).catch(() => {});
};

const publicSettings = (settings) => {
  if (!settings) return DEFAULT_SITE_SETTINGS;
  const { _id, key, createdAt, updatedAt, ...safe } = settings;
  void _id; void key; void createdAt; void updatedAt;
  return { ...DEFAULT_SITE_SETTINGS, ...safe };
};

export const getSiteSettings = async (req, res, next) => {
  void req;
  if (!isDatabaseReady()) return res.json({ success: true, settings: DEFAULT_SITE_SETTINGS });
  try {
    const settings = await getOrSetCache(
      PUBLIC_CACHE_KEYS.siteSettings,
      PUBLIC_CACHE_TTL_SECONDS.siteSettings,
      async () => publicSettings(await getSiteSettingsRecord()),
    );
    return res.json({ success: true, settings });
  } catch (error) { return next(error); }
};

export const updateSiteSettings = async (req, res, next) => {
  if (!isDatabaseReady()) return res.status(503).json({ success: false, message: "Database is unavailable." });
  const allowed = ["showNavbarBrandName", "brandName", "supportHeading", "supportText", "phone", "whatsapp", "email", "location", "responseHours", "averageResponse", "socialLinks"];
  const changes = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
  const phonePattern = /^[6-9]\d{9}$/;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const httpUrlPattern = /^https?:\/\/[^\s]+$/i;
  const limits = { brandName: 80, supportHeading: 120, supportText: 300, email: 254, location: 200, averageResponse: 120 };
  const invalidText = Object.entries(limits).some(([key, max]) => changes[key] !== undefined && String(changes[key]).trim().length > max);
  const invalidHours = changes.responseHours !== undefined && (!Array.isArray(changes.responseHours) || changes.responseHours.length > 14 || changes.responseHours.some((row) => !String(row?.label || "").trim() || !String(row?.hours || "").trim() || String(row.label).length > 60 || String(row.hours).length > 80));
  const invalidSocial = changes.socialLinks !== undefined && ["facebook", "instagram", "youtube"].some((key) => changes.socialLinks?.[key] && (!httpUrlPattern.test(changes.socialLinks[key]) || changes.socialLinks[key].length > 300));
  if ((changes.showNavbarBrandName !== undefined && typeof changes.showNavbarBrandName !== "boolean") || invalidText || invalidHours || invalidSocial || (changes.phone && !phonePattern.test(changes.phone)) || (changes.whatsapp && !phonePattern.test(changes.whatsapp)) || (changes.email && !emailPattern.test(changes.email))) {
    return res.status(400).json({ success: false, message: "Please check the contact settings and try again." });
  }
  try {
    const settings = await saveSiteSettings(changes);
    await invalidateCache(PUBLIC_CACHE_KEYS.siteSettings);
    return res.json({ success: true, message: "Contact information updated.", settings: publicSettings(settings) });
  } catch (error) { return next(error); }
};

export const updateSiteLogo = async (req, res, next) => {
  if (!req.file) return res.status(400).json({ success: false, message: "Please select a logo image." });
  let storedLogo;
  const uploadedLogoUrl = req.file.buffer ? "" : logoUrlFor(req.file);
  if (!isDatabaseReady()) {
    await removeLogoFile(uploadedLogoUrl);
    return res.status(503).json({ success: false, message: "Database is unavailable." });
  }

  try {
    storedLogo = await storeUploadedFile(req.file, "site-image");
    const nextLogoUrl = storedLogo.url;
    const previous = await getSiteSettingsRecord();
    const settings = await saveSiteSettings({ logoUrl: nextLogoUrl });
    await invalidateCache(PUBLIC_CACHE_KEYS.siteSettings);
    if (previous?.logoUrl !== nextLogoUrl) await removeLogoFile(previous?.logoUrl);
    return res.json({ success: true, message: "Site logo updated.", settings: publicSettings(settings) });
  } catch (error) {
    if (storedLogo) await deleteStoredFile({ ...storedLogo, category: "site-image" });
    else await removeLogoFile(uploadedLogoUrl);
    return next(error);
  }
};

export const deleteSiteLogo = async (req, res, next) => {
  void req;
  if (!isDatabaseReady()) return res.status(503).json({ success: false, message: "Database is unavailable." });
  try {
    const settings = await getSiteSettingsRecord();
    const previousLogoUrl = settings?.logoUrl;
    const updated = await saveSiteSettings({ logoUrl: "" });
    await invalidateCache(PUBLIC_CACHE_KEYS.siteSettings);
    await removeLogoFile(previousLogoUrl);
    return res.json({ success: true, message: "Site logo removed. The default G logo is now active.", settings: publicSettings(updated) });
  } catch (error) { return next(error); }
};
