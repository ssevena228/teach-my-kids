import mongoose from "mongoose";
import { Vacancy } from "../models/vacancy.model.js";

const clean = (value) => String(value ?? "").trim();
const list = (value) => {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const normalize = (body) => ({
  title: clean(body.title),
  department: clean(body.department),
  location: clean(body.location),
  type: clean(body.type) || "Full-time",
  experience: clean(body.experience) || "0+ years",
  excerpt: clean(body.excerpt),
  description: clean(body.description),
  skills: list(body.skills),
  isActive: body.isActive === undefined ? true : String(body.isActive) === "true",
  sortOrder: body.sortOrder === "" || body.sortOrder == null ? 0 : Number(body.sortOrder),
});
const validationError = (data) => {
  if (!data.title || !data.location || !data.description) return "Title, location and description are required.";
  if (data.skills.length > 20) return "Add no more than 20 skills.";
  if (!Number.isInteger(data.sortOrder) || data.sortOrder < 0 || data.sortOrder > 100000) {
    return "Sort order must be a whole number between 0 and 100000.";
  }
  return null;
};

const publicVacancy = (vacancy) => {
  const value = vacancy?.toObject ? vacancy.toObject() : vacancy;
  if (!value) return value;
  const { __v, ...safe } = value;
  void __v;
  return safe;
};

export const listPublicVacancies = async (req, res, next) => {
  void req;
  if (mongoose.connection.readyState !== 1) return res.json({ success: true, vacancies: [] });
  try {
    const vacancies = await Vacancy.find({ isActive: true }).sort({ sortOrder: 1, createdAt: -1 }).lean();
    return res.json({ success: true, vacancies: vacancies.map(publicVacancy) });
  } catch (error) {
    return next(error);
  }
};

export const listVacancies = async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) return res.json({ success: true, vacancies: [] });
  try {
    const vacancies = await Vacancy.find().sort({ sortOrder: 1, createdAt: -1 }).lean();
    return res.json({ success: true, vacancies: vacancies.map(publicVacancy) });
  } catch (error) {
    return next(error);
  }
};

export const createVacancy = async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ success: false, message: "Database is unavailable." });
  }

  const data = normalize(req.body);
  if (!data.title || !data.location || !data.description) {
    return res.status(400).json({ success: false, message: "Title, location and description are required." });
  }

  try {
    const vacancy = await Vacancy.create(data);
    return res.status(201).json({ success: true, message: "Vacancy created successfully.", vacancy: publicVacancy(vacancy) });
  } catch (error) {
    return next(error);
  }
};

export const updateVacancy = async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ success: false, message: "Database is unavailable." });
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid vacancy." });
  }

  const data = normalize(req.body);
  if (!data.title || !data.location || !data.description) {
    return res.status(400).json({ success: false, message: "Title, location and description are required." });
  }

  try {
    const vacancy = await Vacancy.findById(req.params.id);
    if (!vacancy) {
      return res.status(404).json({ success: false, message: "Vacancy not found." });
    }

    Object.assign(vacancy, data);
    await vacancy.save();
    return res.json({ success: true, message: "Vacancy updated successfully.", vacancy: publicVacancy(vacancy) });
  } catch (error) {
    return next(error);
  }
};

export const deleteVacancy = async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ success: false, message: "Database is unavailable." });
  }

  try {
    const vacancy = await Vacancy.findByIdAndDelete(req.params.id);
    if (!vacancy) {
      return res.status(404).json({ success: false, message: "Vacancy not found." });
    }
    return res.json({ success: true, message: "Vacancy deleted successfully." });
  } catch (error) {
    return next(error);
  }
};
