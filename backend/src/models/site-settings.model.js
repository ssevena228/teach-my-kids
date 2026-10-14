import mongoose from "mongoose";

const phonePattern = /^[6-9]\d{9}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const httpUrlPattern = /^https?:\/\/[^\s]+$/i;
const socialUrl = () => ({
  type: String,
  trim: true,
  maxlength: 300,
  validate: { validator: (value) => !value || httpUrlPattern.test(value), message: "must be an HTTP or HTTPS URL" },
});
const responseHourSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true, maxlength: 60 },
  hours: { type: String, required: true, trim: true, maxlength: 80 },
}, { _id: false });

export const DEFAULT_SITE_SETTINGS = {
  brandName: "Grow Wing",
  logoUrl: "",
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
    logoUrl: { type: String, trim: true, maxlength: 300 },
    supportHeading: { type: String, trim: true, maxlength: 120 },
    supportText: { type: String, trim: true, maxlength: 300 },
    phone: { type: String, trim: true, match: phonePattern },
    whatsapp: { type: String, trim: true, match: phonePattern },
    email: { type: String, trim: true, lowercase: true, match: emailPattern, maxlength: 254 },
    location: { type: String, trim: true, maxlength: 200 },
    responseHours: {
      type: [responseHourSchema],
      validate: { validator: (rows) => rows.length <= 14, message: "cannot contain more than 14 rows" },
    },
    averageResponse: { type: String, trim: true, maxlength: 120 },
    socialLinks: {
      facebook: socialUrl(),
      instagram: socialUrl(),
      youtube: socialUrl(),
    },
  },
  { timestamps: true }
);

export const SiteSettings = mongoose.model("SiteSettings", siteSettingsSchema);
