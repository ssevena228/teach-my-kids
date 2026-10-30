import { createSubject as insertSubject, createSubjectSlug, deleteSubjectById, listSubjects, updateSubjectById } from "../models/subject.model.js";
import { isDatabaseReady } from "../config/db.js";
import { duplicateEntry, isValidId } from "../utils/database.js";
import { getOrSetCache, invalidateCache } from "../services/cache.service.js";
import { PUBLIC_CACHE_KEYS, PUBLIC_CACHE_TTL_SECONDS } from "../services/public-cache.js";

const clean = (value) => String(value ?? "").trim().replace(/\s+/g, " ");
const ensureDatabase = (res) => {
  if (isDatabaseReady()) return true;
  res.status(503).json({ success: false, message: "Subject service is temporarily unavailable." });
  return false;
};
export const normalizeSubjectPayload = (body) => {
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
export const validateSubjectPayload = (data) => {
  if (data.name.length < 2 || data.name.length > 60) return "Subject name must be between 2 and 60 characters.";
  if (!data.slug) return "Please enter a valid subject name.";
  if ([...data.icon].length > 6) return "Subject icon must be 6 characters or fewer.";
  if (data.description.length > 400) return "Description must be 400 characters or fewer.";
  if (!Number.isInteger(data.sortOrder) || data.sortOrder < 0 || data.sortOrder > 10000) return "Display order must be a whole number between 0 and 10000.";
  return null;
};
const duplicateMessage = (error) => duplicateEntry(error) ? "A subject with this name already exists." : null;

export const listPublicSubjects = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const subjects = await getOrSetCache(
      PUBLIC_CACHE_KEYS.subjects,
      PUBLIC_CACHE_TTL_SECONDS.subjects,
      () => listSubjects({ activeOnly: true }),
    );
    return res.json({ success: true, subjects });
  } catch (error) { return next(error); }
};

export const listAdminSubjects = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const subjects = await listSubjects();
    return res.json({ success: true, subjects });
  } catch (error) { return next(error); }
};

export const createSubject = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const data = normalizeSubjectPayload(req.body);
  const invalid = validateSubjectPayload(data);
  if (invalid) return res.status(400).json({ success: false, message: invalid });
  try {
    const subject = await insertSubject(data);
    await invalidateCache(PUBLIC_CACHE_KEYS.subjects);
    return res.status(201).json({ success: true, message: "Subject created successfully.", subject });
  } catch (error) {
    const message = duplicateMessage(error);
    return message ? res.status(409).json({ success: false, message }) : next(error);
  }
};

export const updateSubject = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid subject." });
  const data = normalizeSubjectPayload(req.body);
  const invalid = validateSubjectPayload(data);
  if (invalid) return res.status(400).json({ success: false, message: invalid });
  try {
    const subject = await updateSubjectById(req.params.id, data);
    if (!subject) return res.status(404).json({ success: false, message: "Subject not found." });
    await invalidateCache(PUBLIC_CACHE_KEYS.subjects);
    return res.json({ success: true, message: "Subject updated successfully.", subject });
  } catch (error) {
    const message = duplicateMessage(error);
    return message ? res.status(409).json({ success: false, message }) : next(error);
  }
};

export const deleteSubject = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid subject." });
  try {
    const deleted = await deleteSubjectById(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Subject not found." });
    await invalidateCache(PUBLIC_CACHE_KEYS.subjects);
    return res.json({ success: true, message: "Subject deleted successfully." });
  } catch (error) { return next(error); }
};
