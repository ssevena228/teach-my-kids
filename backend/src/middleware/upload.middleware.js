import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { featuredImageDirectory, logoDirectory, resumeDirectory } from "../config/paths.js";

export { featuredImageDirectory, logoDirectory, resumeDirectory };

fs.mkdirSync(resumeDirectory, { recursive: true });
fs.mkdirSync(featuredImageDirectory, { recursive: true });
fs.mkdirSync(logoDirectory, { recursive: true });

const storage = multer.memoryStorage();

const allowedTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream",
]);

export const uploadResume = multer({
  storage,
  limits: { fileSize: 500 * 1024, files: 1, fields: 50 },
  fileFilter: (req, file, callback) => {
    void req;
    const extension = path.extname(file.originalname).toLowerCase();
    const validExtension = extension === ".pdf" || extension === ".docx";
    const accepted = validExtension && allowedTypes.has(file.mimetype);
    callback(accepted ? null : new Error("Resume must be a valid PDF or DOCX file."), accepted);
  },
});

const imageStorage = multer.memoryStorage();

export const uploadFeaturedImage = multer({
  storage: imageStorage,
  limits: { fileSize: 1 * 1024 * 1024, files: 3, fields: 30 },
  fileFilter: (req, file, callback) => {
    void req;
    const extension = path.extname(file.originalname).toLowerCase();
    const accepted = [".jpg", ".jpeg", ".png", ".webp"].includes(extension) && ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
    callback(accepted ? null : new Error("Profile photos must be JPG, PNG or WEBP."), accepted);
  },
});

const logoStorage = multer.memoryStorage();

export const uploadLogo = multer({
  storage: logoStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 5 },
  fileFilter: (req, file, callback) => {
    void req;
    const extension = path.extname(file.originalname).toLowerCase();
    const accepted = [".jpg", ".jpeg", ".png", ".webp"].includes(extension) && ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
    callback(accepted ? null : new Error("Logo must be a JPG, PNG or WEBP image."), accepted);
  },
});
