import mongoose from "mongoose";

export const DEFAULT_SITE_SETTINGS = {
  brandName: "Grow Wing",
  supportHeading: "We're Here to Help",
  supportText: "Reach out through any channel — our team responds fast, every day of the week.",
  phone: "6387488141",
  whatsapp: "6387488141",
  email: "info@growingtuition.in",
  location: "Gomti Nagar, Lucknow, Uttar Pradesh",
  responseHours: [
    { label: "Mon – Sat", hours: "9 AM – 8 PM" },
    { label: "Sunday", hours: "10 AM – 5 PM" },
  ],
  averageResponse: "Average response within 2 hours",
  socialLinks: { facebook: "", instagram: "", youtube: "" },
};

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: "contact", immutable: true },
    brandName: { type: String, trim: true, maxlength: 80 },
    supportHeading: { type: String, trim: true, maxlength: 120 },
    supportText: { type: String, trim: true, maxlength: 300 },
    phone: { type: String, trim: true },
    whatsapp: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    location: { type: String, trim: true, maxlength: 200 },
    responseHours: [{ label: { type: String, trim: true }, hours: { type: String, trim: true } }],
    averageResponse: { type: String, trim: true, maxlength: 120 },
    socialLinks: {
      facebook: { type: String, trim: true },
      instagram: { type: String, trim: true },
      youtube: { type: String, trim: true },
    },
  },
  { timestamps: true }
);

export const SiteSettings = mongoose.model("SiteSettings", siteSettingsSchema);
