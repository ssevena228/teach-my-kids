import { createVacancyRecord, deleteVacancyById, listVacancyRecords, updateVacancyById } from "../models/vacancy.model.js";
import { isDatabaseReady } from "../config/db.js";
import { isValidId } from "../utils/database.js";
import { getOrSetCache, invalidateCache } from "../services/cache.service.js";
import { PUBLIC_CACHE_KEYS, PUBLIC_CACHE_TTL_SECONDS } from "../services/public-cache.js";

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
  if (data.title.length > 120 || data.department.length > 80 || data.location.length > 120
    || data.type.length > 60 || data.experience.length > 60 || data.excerpt.length > 220
    || data.description.length > 2000 || data.skills.some((skill) => skill.length > 80)) {
    return "Please keep the vacancy details within their allowed lengths.";
  }
  if (data.skills.length > 20) return "Add no more than 20 skills.";
  if (!Number.isInteger(data.sortOrder) || data.sortOrder < 0 || data.sortOrder > 100000) {
    return "Sort order must be a whole number between 0 and 100000.";
  }
  return null;
};

export const listPublicVacancies = async (req, res, next) => {
  void req;
  if (!isDatabaseReady()) return res.json({ success: true, vacancies: [] });
  try {
    const vacancies = await getOrSetCache(
      PUBLIC_CACHE_KEYS.vacancies,
      PUBLIC_CACHE_TTL_SECONDS.vacancies,
      () => listVacancyRecords({ activeOnly: true }),
    );
    return res.json({ success: true, vacancies });
  } catch (error) {
    return next(error);
  }
};

export const listVacancies = async (req, res, next) => {
  if (!isDatabaseReady()) return res.json({ success: true, vacancies: [] });
  try {
    return res.json({ success: true, vacancies: await listVacancyRecords() });
  } catch (error) {
    return next(error);
  }
};

export const createVacancy = async (req, res, next) => {
  if (!isDatabaseReady()) {
    return res.status(503).json({ success: false, message: "Database is unavailable." });
  }

  const data = normalize(req.body);
  const invalid = validationError(data);
  if (invalid) return res.status(400).json({ success: false, message: invalid });

  try {
    const vacancy = await createVacancyRecord(data);
    await invalidateCache(PUBLIC_CACHE_KEYS.vacancies);
    return res.status(201).json({ success: true, message: "Vacancy created successfully.", vacancy });
  } catch (error) {
    return next(error);
  }
};

export const updateVacancy = async (req, res, next) => {
  if (!isDatabaseReady()) {
    return res.status(503).json({ success: false, message: "Database is unavailable." });
  }

  if (!isValidId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid vacancy." });
  }

  const data = normalize(req.body);
  const invalid = validationError(data);
  if (invalid) return res.status(400).json({ success: false, message: invalid });

  try {
    const vacancy = await updateVacancyById(req.params.id, data);
    if (!vacancy) {
      return res.status(404).json({ success: false, message: "Vacancy not found." });
    }

    await invalidateCache(PUBLIC_CACHE_KEYS.vacancies);
    return res.json({ success: true, message: "Vacancy updated successfully.", vacancy });
  } catch (error) {
    return next(error);
  }
};

export const deleteVacancy = async (req, res, next) => {
  if (!isDatabaseReady()) {
    return res.status(503).json({ success: false, message: "Database is unavailable." });
  }

  try {
    const deleted = await deleteVacancyById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Vacancy not found." });
    }
    await invalidateCache(PUBLIC_CACHE_KEYS.vacancies);
    return res.json({ success: true, message: "Vacancy deleted successfully." });
  } catch (error) {
    return next(error);
  }
};
