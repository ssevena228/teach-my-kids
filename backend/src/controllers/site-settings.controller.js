import mongoose from "mongoose";
import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_SITE_SETTINGS, SiteSettings } from "../models/site-settings.model.js";
import { logoDirectory } from "../config/paths.js";
import { deleteStoredFile, storeUploadedFile } from "../services/google-drive.service.js";

const logoUrlFor = (file) => `/uploads/logos/${file.filename}`;
const removeLogoFile = async (logoUrl) => {
  if (logoUrl?.startsWith("/api/drive-media/")) return deleteStoredFile({ url: logoUrl, category: "site-image" });
  if (!logoUrl?.startsWith("/uploads/logos/")) return;
  await fs.unlink(path.join(logoDirectory, path.basename(logoUrl))).catch(() => {});
};

const publicSettings = (settings) => {
  const value = settings?.toObject ? settings.toObject() : settings;
  if (!value) return DEFAULT_SITE_SETTINGS;
  const { _id, __v, key, createdAt, updatedAt, ...safe } = value;
  void _id; void __v; void key; void createdAt; void updatedAt;
  return { ...DEFAULT_SITE_SETTINGS, ...safe };
};

export const getSiteSettings = async (req, res, next) => {
  void req;
  if (mongoose.connection.readyState !== 1) return res.json({ success: true, settings: DEFAULT_SITE_SETTINGS });
  try {
    const settings = await SiteSettings.findOne({ key: "contact" });
    return res.json({ success: true, settings: publicSettings(settings) });
  } catch (error) { return next(error); }
};

export const updateSiteSettings = async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ success: false, message: "Database is unavailable." });
  const allowed = ["brandName", "supportHeading", "supportText", "phone", "whatsapp", "email", "location", "responseHours", "averageResponse", "socialLinks"];
  const changes = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
  try {
    const settings = await SiteSettings.findOneAndUpdate(
      { key: "contact" },
      { $set: changes, $setOnInsert: { key: "contact" } },
      { new: true, upsert: true, runValidators: true }
    );
    return res.json({ success: true, message: "Contact information updated.", settings: publicSettings(settings) });
  } catch (error) { return next(error); }
};

export const updateSiteLogo = async (req, res, next) => {
  if (!req.file) return res.status(400).json({ success: false, message: "Please select a logo image." });
  let storedLogo;
  const uploadedLogoUrl = req.file.buffer ? "" : logoUrlFor(req.file);
  if (mongoose.connection.readyState !== 1) {
    await removeLogoFile(uploadedLogoUrl);
    return res.status(503).json({ success: false, message: "Database is unavailable." });
  }

  try {
    storedLogo = await storeUploadedFile(req.file, "site-image");
    const nextLogoUrl = storedLogo.url;
    const previous = await SiteSettings.findOne({ key: "contact" }).select("logoUrl").lean();
    const settings = await SiteSettings.findOneAndUpdate(
      { key: "contact" },
      { $set: { logoUrl: nextLogoUrl }, $setOnInsert: { key: "contact" } },
      { new: true, upsert: true, runValidators: true },
    );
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
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ success: false, message: "Database is unavailable." });
  try {
    const settings = await SiteSettings.findOne({ key: "contact" });
    const previousLogoUrl = settings?.logoUrl;
    if (settings) {
      settings.logoUrl = "";
      await settings.save();
    }
    await removeLogoFile(previousLogoUrl);
    return res.json({ success: true, message: "Site logo removed. The default G logo is now active.", settings: publicSettings(settings) });
  } catch (error) { return next(error); }
};
