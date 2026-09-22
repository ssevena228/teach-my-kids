import mongoose from "mongoose";

export const createSubjectSlug = (value) => String(value || "")
  .trim()
  .toLowerCase()
  .normalize("NFKD")
  .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
  .replace(/^-+|-+$/g, "");

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    normalizedName: { type: String, required: true, unique: true, select: false },
    slug: { type: String, required: true, unique: true, maxlength: 90 },
    icon: { type: String, trim: true, maxlength: 12, default: "✦" },
    description: { type: String, trim: true, maxlength: 400, default: "" },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0, min: 0, max: 10000 },
  },
  { timestamps: true }
);

subjectSchema.index({ isActive: 1, sortOrder: 1, name: 1 });

export const Subject = mongoose.model("Subject", subjectSchema);

const defaultSubjects = [
  ["Mathematics", "∑"], ["Science", "⚗"], ["English", "Aa"], ["Hindi", "अ"],
  ["Social Science", "◎"], ["Environmental Studies (EVS)", "♧"], ["Physics", "λ"],
  ["Chemistry", "H₂"], ["Biology", "✿"], ["Computer Science", "</>"],
  ["Accountancy", "₹"], ["Business Studies", "▦"], ["Economics", "↗"],
  ["Geography", "⌖"], ["History", "◷"], ["Political Science", "⚖"],
  ["Sanskrit", "सं"], ["JEE Preparation", "J"], ["NEET Preparation", "N"],
  ["CUET Preparation", "C"],
];

export const seedSubjectsOnFirstInstall = async (connection) => {
  const metadata = connection.db.collection("application_meta");
  const markerId = "subject_catalog_seed_v1";
  if (await metadata.findOne({ _id: markerId })) return;
  await Subject.init();
  if (await Subject.countDocuments() === 0) {
    await Subject.insertMany(defaultSubjects.map(([name, icon], index) => ({
      name,
      normalizedName: name.toLocaleLowerCase("en-IN"),
      slug: createSubjectSlug(name),
      icon,
      sortOrder: (index + 1) * 10,
    })));
  }
  await metadata.updateOne({ _id: markerId }, { $set: { completedAt: new Date() } }, { upsert: true });
};
