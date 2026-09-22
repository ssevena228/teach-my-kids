import mongoose from "mongoose";
import { DEFAULT_SITE_SETTINGS, SiteSettings } from "../models/site-settings.model.js";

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
