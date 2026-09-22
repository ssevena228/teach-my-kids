import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";

export const resumeDirectory = path.resolve("uploads", "resumes");
export const featuredImageDirectory = path.resolve("uploads", "featured");

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    void req;
    void file;
    fs.mkdirSync(resumeDirectory, { recursive: true });
    callback(null, resumeDirectory);
  },
  filename: (req, file, callback) => {
    void req;
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${Date.now()}-${crypto.randomUUID()}${extension}`);
  },
});

const allowedTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  // Some browsers/operating systems send otherwise valid files using this
  // generic MIME type. The extension is still restricted below.
  "application/octet-stream",
]);

export const uploadResume = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    void req;
    const extension = path.extname(file.originalname).toLowerCase();
    const validExtension = extension === ".pdf" || extension === ".docx";
    const accepted = validExtension && allowedTypes.has(file.mimetype);
    callback(accepted ? null : new Error("Resume must be a valid PDF or DOCX file."), accepted);
  },
});

const imageStorage = multer.diskStorage({
  destination: (req, file, callback) => {
    void req; void file;
    fs.mkdirSync(featuredImageDirectory, { recursive: true });
    callback(null, featuredImageDirectory);
  },
  filename: (req, file, callback) => {
    void req;
    callback(null, `${Date.now()}-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
  },
});

export const uploadFeaturedImage = multer({
  storage: imageStorage,
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    void req;
    const extension = path.extname(file.originalname).toLowerCase();
    const accepted = [".jpg", ".jpeg", ".png", ".webp"].includes(extension) && ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
    callback(accepted ? null : new Error("Profile image must be JPG, PNG or WEBP."), accepted);
  },
});
