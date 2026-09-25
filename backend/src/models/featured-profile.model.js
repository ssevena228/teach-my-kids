import mongoose from "mongoose";

const featuredProfileSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["teacher", "student", "specialist"], required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    qualification: { type: String, trim: true, maxlength: 160 },
    subjects: [{ type: String, trim: true, maxlength: 60 }],
    locations: [{ type: String, trim: true, maxlength: 100 }],
    experience: { type: Number, min: 0, max: 70 },
    school: { type: String, trim: true, maxlength: 160 },
    classGrade: { type: String, trim: true, maxlength: 80 },
    achievement: { type: String, trim: true, maxlength: 300 },
    imageUrl: { type: String, trim: true, maxlength: 500 },
    galleryImages: {
      type: [{ type: String, trim: true, maxlength: 500 }],
      default: [],
      validate: { validator: (images) => images.length <= 2, message: "A teacher profile can have up to two gallery images." },
    },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "TeacherRegistration", default: null },
    consentConfirmed: { type: Boolean, default: false },
    description: { type: String, trim: true, maxlength: 1500 },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

featuredProfileSchema.index({ type: 1, isActive: 1, sortOrder: 1, createdAt: -1 });

export const FeaturedProfile = mongoose.model("FeaturedProfile", featuredProfileSchema);
