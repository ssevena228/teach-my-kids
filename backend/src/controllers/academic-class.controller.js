import mongoose from "mongoose";
import { AcademicClass } from "../models/academic-class.model.js";

const clean = (value) => String(value ?? "").trim().replace(/\s+/g, " ");
const ensureDatabase = (res) => {
  if (mongoose.connection.readyState === 1) return true;
  res.status(503).json({ success: false, message: "Class service is temporarily unavailable." });
  return false;
};
const serialize = (academicClass) => {
  const value = academicClass?.toObject ? academicClass.toObject() : academicClass;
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
    isActive: body.isActive === undefined ? true : String(body.isActive) === "true",
    sortOrder: body.sortOrder === "" || body.sortOrder == null ? 0 : Number(body.sortOrder),
  };
};
const validate = (data) => {
  if (data.name.length < 2 || data.name.length > 60) return "Class name must be between 2 and 60 characters.";
  if (!Number.isInteger(data.sortOrder) || data.sortOrder < 0 || data.sortOrder > 10000) return "Display order must be a whole number between 0 and 10000.";
  return null;
};
const duplicateMessage = (error) => error?.code === 11000 ? "A class with this name already exists." : null;

export const listPublicClasses = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const classes = await AcademicClass.find({ isActive: true }).select("name sortOrder").sort({ sortOrder: 1, name: 1 }).lean();
    return res.json({ success: true, classes });
  } catch (error) { return next(error); }
};

export const listAdminClasses = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const classes = await AcademicClass.find().sort({ sortOrder: 1, name: 1 }).lean();
    return res.json({ success: true, classes: classes.map(serialize) });
  } catch (error) { return next(error); }
};

export const createClass = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const data = getData(req.body);
  const invalid = validate(data);
  if (invalid) return res.status(400).json({ success: false, message: invalid });
  try {
    const academicClass = await AcademicClass.create(data);
    return res.status(201).json({ success: true, message: "Class created successfully.", class: serialize(academicClass) });
  } catch (error) {
    const message = duplicateMessage(error);
    return message ? res.status(409).json({ success: false, message }) : next(error);
  }
};

export const updateClass = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid class." });
  const data = getData(req.body);
  const invalid = validate(data);
  if (invalid) return res.status(400).json({ success: false, message: invalid });
  try {
    const academicClass = await AcademicClass.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!academicClass) return res.status(404).json({ success: false, message: "Class not found." });
    return res.json({ success: true, message: "Class updated successfully.", class: serialize(academicClass) });
  } catch (error) {
    const message = duplicateMessage(error);
    return message ? res.status(409).json({ success: false, message }) : next(error);
  }
};

export const deleteClass = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid class." });
  try {
    const academicClass = await AcademicClass.findByIdAndDelete(req.params.id);
    if (!academicClass) return res.status(404).json({ success: false, message: "Class not found." });
    return res.json({ success: true, message: "Class deleted successfully." });
  } catch (error) { return next(error); }
};
