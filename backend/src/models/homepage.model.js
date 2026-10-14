import mongoose from "mongoose";

const text = (max = 200) => ({ type: String, trim: true, maxlength: max });
const homepageSchema = new mongoose.Schema({
  key: { type: String, default: "homepage", unique: true },
  serviceAreas: {
    type: [{ type: String, trim: true, maxlength: 100 }],
    validate: { validator: (areas) => areas.length <= 100, message: "cannot contain more than 100 entries" },
  },
  testimonials: [{
    name: { ...text(100), required: true }, classGrade: { ...text(80), required: true },
    review: { ...text(1000), required: true }, location: text(100),
    rating: { type: Number, min: 1, max: 5, required: true, validate: Number.isInteger },
    consentConfirmed: { type: Boolean, default: false }, isPublished: { type: Boolean, default: false },
  }],
  policies: {
    privacy: text(20000), terms: text(20000), cancellation: text(20000),
  },
}, { timestamps: true });

const enquirySchema = new mongoose.Schema({
  classGrade: { ...text(80), required: true }, subject: { ...text(120), required: true },
  location: { ...text(160), required: true }, tuitionMode: { type: String, enum: ["Home Tuition"], required: true },
  contactNumber: { type: String, match: /^[6-9]\d{9}$/, required: true },
  preferredTiming: { ...text(100), required: true }, tutorId: { type: mongoose.Schema.Types.ObjectId, ref: "FeaturedProfile", default: null },
  contactConsent: { type: Boolean, required: true, validate: (value) => value === true },
  status: { type: String, enum: ["new", "contacted", "matched", "closed"], default: "new" },
}, { timestamps: true });
enquirySchema.index({ createdAt: -1 });
export const Homepage = mongoose.model("Homepage", homepageSchema);
export const Enquiry = mongoose.model("Enquiry", enquirySchema);
