import fs from "node:fs/promises";
import path from "node:path";
import { createFeaturedProfileRecord, deleteFeaturedProfileById, findFeaturedProfileById, listFeaturedProfileRecords, updateFeaturedProfileById } from "../models/featured-profile.model.js";
import { featuredImageDirectory } from "../middleware/upload.middleware.js";
import { deleteStoredFile, storeUploadedFile } from "../services/google-drive.service.js";
import { isDatabaseReady } from "../config/db.js";
import { isValidId } from "../utils/database.js";
import { getOrSetCache, invalidateCache } from "../services/cache.service.js";
import { PUBLIC_CACHE_KEYS, PUBLIC_CACHE_TTL_SECONDS } from "../services/public-cache.js";

const clean = (value) => String(value ?? "").trim();
const list = (value) => (Array.isArray(value) ? value : clean(value).split(",")).map(clean).filter(Boolean);
const publicProfile = (profile) => {
  return profile;
};
const ensureDatabase = (res) => {
  if (isDatabaseReady()) return true;
  res.status(503).json({ success: false, message: "Featured profile service is temporarily unavailable." });
  return false;
};
const removeImage = async (imageUrl) => {
  if (imageUrl?.startsWith("/api/drive-media/")) {
    await deleteStoredFile({ url: imageUrl, category: "image" });
    return;
  }
  if (!imageUrl?.startsWith("/uploads/featured/")) return;
  const filename = path.basename(imageUrl);
  await fs.unlink(path.join(featuredImageDirectory, filename)).catch(() => {});
};
const uploadedFiles = (req, field) => {
  if (field === "image" && req.file) return [req.file];
  return Array.isArray(req.files?.[field]) ? req.files[field] : [];
};
const uploadedUrl = (file) => `/uploads/featured/${file.filename}`;
const imageCategoryFor = (type) => type === "student" ? "student-image" : "teacher-image";
const removeUploadedFiles = async (req) => {
  const files = [...uploadedFiles(req, "image"), ...uploadedFiles(req, "galleryImages")];
  await Promise.all(files.map((file) => removeImage(uploadedUrl(file))));
};
export const normalizeFeaturedProfilePayload = (body) => {
  const type = clean(body.type);
  const data = {
    type,
    name: clean(body.name),
    ...(body.teacherId !== undefined ? { teacherId: body.teacherId || null } : {}),
    ...(body.consentConfirmed !== undefined ? { consentConfirmed: String(body.consentConfirmed) === "true" } : {}),
    ...(body.description !== undefined ? { description: clean(body.description) } : {}),
    ...(body.locations !== undefined ? { locations: list(body.locations) } : {}),
    qualification: clean(body.qualification),
    subjects: list(body.subjects),
    experience: body.experience === "" || body.experience == null ? undefined : Number(body.experience),
    school: clean(body.school),
    classGrade: clean(body.classGrade),
    achievement: clean(body.achievement),
    isActive: body.isActive === undefined ? true : String(body.isActive) === "true",
    sortOrder: body.sortOrder === "" || body.sortOrder == null ? 0 : Number(body.sortOrder),
  };
  if (["teacher", "specialist"].includes(type)) {
    data.school = undefined;
    data.classGrade = undefined;
    data.achievement = undefined;
  }
  if (type === "specialist") data.teacherId = null;
  if (type === "student") {
    data.teacherId = null;
    data.qualification = undefined;
    data.subjects = [];
    data.experience = undefined;
  }
  return data;
};
export const validateFeaturedProfilePayload = (data) => {
  if (data.isActive && !data.consentConfirmed) return "Confirm publication permission before activating this profile.";
  if (data.teacherId && !isValidId(data.teacherId)) return "Please select a valid registered tutor.";
  if (!["teacher", "student", "specialist"].includes(data.type)) return "Please select teacher, student or subject specialist.";
  if (data.name.length < 2 || data.name.length > 100) return "Please enter a valid name.";
  if (!Number.isInteger(data.sortOrder) || data.sortOrder < 0 || data.sortOrder > 4294967295) return "Display order must be a positive whole number.";
  if ((data.qualification || "").length > 160 || (data.subjects || []).some((item) => item.length > 60)
    || (data.locations || []).some((item) => item.length > 100) || (data.school || "").length > 160
    || (data.classGrade || "").length > 80 || (data.achievement || "").length > 300
    || (data.description || "").length > 1500) return "Please keep the profile details within their allowed lengths.";
  if (["teacher", "specialist"].includes(data.type) && (!data.qualification || !data.subjects.length || !Number.isFinite(data.experience) || data.experience < 0 || data.experience > 70)) return "Teacher qualification, subjects and experience are required.";
  if (data.type === "student" && (!data.school || !data.classGrade || !data.achievement)) return "Student school, class and achievement are required.";
  return null;
};

export const listPublicFeaturedProfiles = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const data = await getOrSetCache(
      PUBLIC_CACHE_KEYS.featuredProfiles,
      PUBLIC_CACHE_TTL_SECONDS.featuredProfiles,
      async () => {
        // Keep the original publication contract: all active admin-managed profiles
        // remain visible, including records created before optional metadata existed.
        const profiles = await listFeaturedProfileRecords({ activeOnly: true });
        const teacherProfile = (profile) => ({
          _id: profile._id, name: profile.name, qualification: profile.qualification,
          experience: profile.experience, subjects: profile.subjects || [],
          locations: profile.locations?.length ? profile.locations : profile.type === "teacher" && profile.teacherId && !profile.teacherId.deletedAt ? profile.teacherId.preferredLocations || [] : [],
          imageUrl: profile.imageUrl, galleryImages: profile.galleryImages || [], description: profile.description,
          verified: Boolean(profile.type === "teacher" && profile.teacherId?.verificationStatus === "verified" && !profile.teacherId.deletedAt),
        });
        const teachers = profiles.filter((profile) => profile.type === "teacher").map(teacherProfile);
        const specialists = profiles.filter((profile) => profile.type === "specialist").map(teacherProfile);
        const students = profiles.filter((profile) => profile.type === "student").map(({ _id, name, school, classGrade, achievement, imageUrl }) => ({ _id, name, school, classGrade, achievement, imageUrl }));
        return { teachers, students, specialists };
      },
    );
    return res.json({ success: true, ...data });
  } catch (error) { return next(error); }
};

export const listFeaturedProfiles = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const profiles = await listFeaturedProfileRecords();
    return res.json({ success: true, profiles: profiles.map(publicProfile) });
  } catch (error) { return next(error); }
};

export const createFeaturedProfile = async (req, res, next) => {
  if (!ensureDatabase(res)) { await removeUploadedFiles(req); return; }
  const data = normalizeFeaturedProfilePayload(req.body);
  const invalid = validateFeaturedProfilePayload(data);
  if (invalid) { await removeUploadedFiles(req); return res.status(400).json({ success: false, message: invalid }); }
  const primaryFile = uploadedFiles(req, "image")[0];
  const galleryFiles = uploadedFiles(req, "galleryImages");
  const supportsGallery = ["teacher", "specialist"].includes(data.type);
  const imageCategory = imageCategoryFor(data.type);
  let storedFiles = [];
  try {
    if (!supportsGallery) await Promise.all(galleryFiles.map((file) => removeImage(uploadedUrl(file))));
    const primaryStored = primaryFile ? await storeUploadedFile(primaryFile, imageCategory) : null;
    const galleryStored = supportsGallery ? await Promise.all(galleryFiles.map((file) => storeUploadedFile(file, imageCategory))) : [];
    storedFiles = [primaryStored, ...galleryStored].filter(Boolean);
    const profile = await createFeaturedProfileRecord({
      ...data,
      imageUrl: primaryStored?.url || "",
      galleryImages: galleryStored.map((item) => item.url),
    });
    await invalidateCache(PUBLIC_CACHE_KEYS.featuredProfiles);
    return res.status(201).json({ success: true, message: "Featured profile created.", profile: publicProfile(profile) });
  } catch (error) { await Promise.all(storedFiles.map((item) => deleteStoredFile({ ...item, category: imageCategory }))); await removeUploadedFiles(req); return next(error); }
};

export const updateFeaturedProfile = async (req, res, next) => {
  if (!ensureDatabase(res)) { await removeUploadedFiles(req); return; }
  if (!isValidId(req.params.id)) { await removeUploadedFiles(req); return res.status(400).json({ success: false, message: "Invalid featured profile." }); }
  const data = normalizeFeaturedProfilePayload(req.body);
  const invalid = validateFeaturedProfilePayload(data);
  if (invalid) { await removeUploadedFiles(req); return res.status(400).json({ success: false, message: invalid }); }
  const primaryFile = uploadedFiles(req, "image")[0];
  const galleryFiles = uploadedFiles(req, "galleryImages");
  const imageCategory = imageCategoryFor(data.type);
  let storedFiles = [];
  try {
    const profile = await findFeaturedProfileById(req.params.id);
    if (!profile) { await removeUploadedFiles(req); return res.status(404).json({ success: false, message: "Featured profile not found." }); }
    const oldImage = profile.imageUrl;
    const oldGallery = [...(profile.galleryImages || [])];
    const supportsGallery = ["teacher", "specialist"].includes(data.type);
    const replaceGallery = galleryFiles.length > 0 || String(req.body.removeGalleryImages) === "true" || !supportsGallery;
    storedFiles = await Promise.all([primaryFile, ...galleryFiles].filter(Boolean).map((file) => storeUploadedFile(file, imageCategory)));
    const primaryStored = primaryFile ? storedFiles[0] : null;
    const galleryStored = primaryFile ? storedFiles.slice(1) : storedFiles;
    const nextData = { ...profile, ...data, teacherId: data.teacherId !== undefined ? data.teacherId : profile.teacherId };
    if (primaryStored) nextData.imageUrl = primaryStored.url;
    if (replaceGallery) nextData.galleryImages = supportsGallery ? galleryStored.map((item) => item.url) : [];
    const updated = await updateFeaturedProfileById(req.params.id, nextData);
    await invalidateCache(PUBLIC_CACHE_KEYS.featuredProfiles);
    if (primaryFile && oldImage !== updated.imageUrl) await removeImage(oldImage);
    if (replaceGallery) await Promise.all(oldGallery.filter((url) => !updated.galleryImages.includes(url)).map(removeImage));
    return res.json({ success: true, message: "Featured profile updated.", profile: publicProfile(updated) });
  } catch (error) { await Promise.all(storedFiles.map((item) => deleteStoredFile({ ...item, category: imageCategory }))); await removeUploadedFiles(req); return next(error); }
};

export const deleteFeaturedProfile = async (req, res, next) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid featured profile." });
  if (!ensureDatabase(res)) return;
  try {
    const profile = await findFeaturedProfileById(req.params.id);
    if (!profile) return res.status(404).json({ success: false, message: "Featured profile not found." });
    await deleteFeaturedProfileById(req.params.id);
    await invalidateCache(PUBLIC_CACHE_KEYS.featuredProfiles);
    await Promise.all([profile.imageUrl, ...(profile.galleryImages || [])].map(removeImage));
    return res.json({ success: true, message: "Featured profile deleted." });
  } catch (error) { return next(error); }
};
