import { createAcademicClass, deleteAcademicClassById, listClasses, updateAcademicClassById } from "../models/academic-class.model.js";
import { isDatabaseReady } from "../config/db.js";
import { duplicateEntry, isValidId } from "../utils/database.js";
import { getOrSetCache, invalidateCache } from "../services/cache.service.js";
import { PUBLIC_CACHE_KEYS, PUBLIC_CACHE_TTL_SECONDS } from "../services/public-cache.js";

const clean = (value) => String(value ?? "").trim().replace(/\s+/g, " ");
const ensureDatabase = (res) => {
  if (isDatabaseReady()) return true;
  res.status(503).json({ success: false, message: "Class service is temporarily unavailable." });
  return false;
};
export const normalizeAcademicClassPayload = (body) => {
  const name = clean(body.name);
  return {
    name,
    normalizedName: name.toLocaleLowerCase("en-IN"),
    isActive: body.isActive === undefined ? true : String(body.isActive) === "true",
    sortOrder: body.sortOrder === "" || body.sortOrder == null ? 0 : Number(body.sortOrder),
  };
};
export const validateAcademicClassPayload = (data) => {
  if (data.name.length < 2 || data.name.length > 60) return "Class name must be between 2 and 60 characters.";
  if (!Number.isInteger(data.sortOrder) || data.sortOrder < 0 || data.sortOrder > 10000) return "Display order must be a whole number between 0 and 10000.";
  return null;
};
const duplicateMessage = (error) => duplicateEntry(error) ? "A class with this name already exists." : null;

export const listPublicClasses = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const classes = await getOrSetCache(
      PUBLIC_CACHE_KEYS.classes,
      PUBLIC_CACHE_TTL_SECONDS.classes,
      () => listClasses({ activeOnly: true }),
    );
    return res.json({ success: true, classes });
  } catch (error) { return next(error); }
};

export const listAdminClasses = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const classes = await listClasses();
    return res.json({ success: true, classes });
  } catch (error) { return next(error); }
};

export const createClass = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const data = normalizeAcademicClassPayload(req.body);
  const invalid = validateAcademicClassPayload(data);
  if (invalid) return res.status(400).json({ success: false, message: invalid });
  try {
    const academicClass = await createAcademicClass(data);
    await invalidateCache(PUBLIC_CACHE_KEYS.classes);
    return res.status(201).json({ success: true, message: "Class created successfully.", class: academicClass });
  } catch (error) {
    const message = duplicateMessage(error);
    return message ? res.status(409).json({ success: false, message }) : next(error);
  }
};

export const updateClass = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid class." });
  const data = normalizeAcademicClassPayload(req.body);
  const invalid = validateAcademicClassPayload(data);
  if (invalid) return res.status(400).json({ success: false, message: invalid });
  try {
    const academicClass = await updateAcademicClassById(req.params.id, data);
    if (!academicClass) return res.status(404).json({ success: false, message: "Class not found." });
    await invalidateCache(PUBLIC_CACHE_KEYS.classes);
    return res.json({ success: true, message: "Class updated successfully.", class: academicClass });
  } catch (error) {
    const message = duplicateMessage(error);
    return message ? res.status(409).json({ success: false, message }) : next(error);
  }
};

export const deleteClass = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid class." });
  try {
    const deleted = await deleteAcademicClassById(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Class not found." });
    await invalidateCache(PUBLIC_CACHE_KEYS.classes);
    return res.json({ success: true, message: "Class deleted successfully." });
  } catch (error) { return next(error); }
};
