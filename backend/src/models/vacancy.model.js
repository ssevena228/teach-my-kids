import mongoose from "mongoose";

const vacancySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    department: { type: String, trim: true, maxlength: 80 },
    location: { type: String, trim: true, maxlength: 120 },
    type: { type: String, trim: true, maxlength: 60, default: "Full-time" },
    experience: { type: String, trim: true, maxlength: 60, default: "0+ years" },
    excerpt: { type: String, trim: true, maxlength: 220 },
    description: { type: String, trim: true, maxlength: 2000 },
    skills: [{ type: String, trim: true, maxlength: 80 }],
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0, min: 0, max: 100000, validate: Number.isInteger },
  },
  { timestamps: true }
);

vacancySchema.index({ isActive: 1, sortOrder: 1, createdAt: -1 });

export const Vacancy = mongoose.model("Vacancy", vacancySchema);
