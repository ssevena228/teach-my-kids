import mongoose from "mongoose";

const academicClassSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    normalizedName: { type: String, required: true, unique: true, select: false },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0, min: 0, max: 10000 },
  },
  { timestamps: true }
);

academicClassSchema.index({ isActive: 1, sortOrder: 1, name: 1 });

export const AcademicClass = mongoose.model("AcademicClass", academicClassSchema);

const defaultClasses = [
  ...Array.from({ length: 12 }, (_, index) => `Class ${index + 1}`),
  "Class 1–5", "Class 6–8", "Class 9–10", "Class 11–12",
  "JEE Preparation", "NEET Preparation", "CUET Preparation",
  "Computer Courses", "Competitive Exams",
];

export const seedClassesOnFirstInstall = async (connection) => {
  const metadata = connection.db.collection("application_meta");
  const markerId = "academic_class_catalog_seed_v1";
  if (await metadata.findOne({ _id: markerId })) return;
  await AcademicClass.init();
  if (await AcademicClass.countDocuments() === 0) {
    await AcademicClass.insertMany(defaultClasses.map((name, index) => ({
      name,
      normalizedName: name.toLocaleLowerCase("en-IN"),
      sortOrder: (index + 1) * 10,
    })));
  }
  await metadata.updateOne({ _id: markerId }, { $set: { completedAt: new Date() } }, { upsert: true });
};
