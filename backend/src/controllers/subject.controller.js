import mongoose from "mongoose";
import { createSubjectSlug, Subject } from "../models/subject.model.js";

const clean = (value) => String(value ?? "").trim().replace(/\s+/g, " ");
const ensureDatabase = (res) => {
  if (mongoose.connection.readyState === 1) return true;
  res.status(503).json({ success: false, message: "Subject service is temporarily unavailable." });
  return false;
};
const serialize = (subject) => {
  const value = subject?.toObject ? subject.toObject() : subject;
  if (!value) return value;
  const { normalizedName, __v, ...safe } = value;
  void normalizedName;
  void __v;
  return safe;
};
const getData = (body) => {
  const name = clean(body.name);
  return {
    name,
    normalizedName: name.toLocaleLowerCase("en-IN"),
    slug: createSubjectSlug(name),
    icon: clean(body.icon) || "✦",
    description: clean(body.description),
    isActive: body.isActive === undefined ? true : String(body.isActive) === "true",
    sortOrder: body.sortOrder === "" || body.sortOrder == null ? 0 : Number(body.sortOrder),
  };
};
const validate = (data) => {
  if (data.name.length < 2 || data.name.length > 60) return "Subject name must be between 2 and 60 characters.";
  if (!data.slug) return "Please enter a valid subject name.";
  if ([...data.icon].length > 6) return "Subject icon must be 6 characters or fewer.";
  if (data.description.length > 400) return "Description must be 400 characters or fewer.";
  if (!Number.isInteger(data.sortOrder) || data.sortOrder < 0 || data.sortOrder > 10000) return "Display order must be a whole number between 0 and 10000.";
  return null;
};
const duplicateMessage = (error) => error?.code === 11000 ? "A subject with this name already exists." : null;

export const listPublicSubjects = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const subjects = await Subject.find({ isActive: true }).select("name slug icon description sortOrder").sort({ sortOrder: 1, name: 1 }).lean();
    return res.json({ success: true, subjects });
  } catch (error) { return next(error); }
};

export const listAdminSubjects = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const subjects = await Subject.find().sort({ sortOrder: 1, name: 1 }).lean();
    return res.json({ success: true, subjects: subjects.map(serialize) });
  } catch (error) { return next(error); }
};

export const createSubject = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const data = getData(req.body);
  const invalid = validate(data);
  if (invalid) return res.status(400).json({ success: false, message: invalid });
  try {
    const subject = await Subject.create(data);
    return res.status(201).json({ success: true, message: "Subject created successfully.", subject: serialize(subject) });
  } catch (error) {
    const message = duplicateMessage(error);
    return message ? res.status(409).json({ success: false, message }) : next(error);
  }
};

export const updateSubject = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid subject." });
  const data = getData(req.body);
  const invalid = validate(data);
  if (invalid) return res.status(400).json({ success: false, message: invalid });
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!subject) return res.status(404).json({ success: false, message: "Subject not found." });
    return res.json({ success: true, message: "Subject updated successfully.", subject: serialize(subject) });
  } catch (error) {
    const message = duplicateMessage(error);
    return message ? res.status(409).json({ success: false, message }) : next(error);
  }
};

export const deleteSubject = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid subject." });
  try {
    const subject = await Subject.findByIdAndDelete(req.params.id);
    if (!subject) return res.status(404).json({ success: false, message: "Subject not found." });
    return res.json({ success: true, message: "Subject deleted successfully." });
  } catch (error) { return next(error); }
};
