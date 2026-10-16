const knownUploadMessages = new Set([
  "Resume must be a valid PDF or DOCX file.",
  "Profile photos must be JPG, PNG or WEBP.",
  "Logo must be a JPG, PNG or WEBP image.",
]);

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: "Route not found.", requestId: req.id });
};

export const errorHandler = (error, req, res, next) => {
  void next;

  if (error.code === "LIMIT_FILE_SIZE") {
    const field = error.field || "file";
    const message = field === "logo"
      ? "Logo must be 5 MB or smaller."
      : field === "image" || field === "galleryImages"
        ? "Image must be 1 MB or smaller."
        : "Resume must be 500 KB or smaller.";
    return res.status(413).json({ success: false, message, requestId: req.id });
  }
  if (error.name === "MulterError" || knownUploadMessages.has(error.message)) {
    return res.status(400).json({ success: false, message: error.message, requestId: req.id });
  }
  if (error.code === "TEACHER_HAS_ACTIVE_STUDENTS") return res.status(409).json({ success: false, code: error.code, message: error.message, requestId: req.id });
  if (error.code === "ER_DUP_ENTRY" && String(error.message).includes("uq_portal_teacher_email")) return res.status(409).json({ success: false, message: "This email is reserved by another teacher account. Check current and archived teachers and restore the original profile if appropriate.", requestId: req.id });
  if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: "A record with the same unique value already exists.", requestId: req.id });
  if (error.code === "ER_NO_REFERENCED_ROW_2") return res.status(400).json({ success: false, message: "The selected related record does not exist.", requestId: req.id });
  if (error.code === "ER_ROW_IS_REFERENCED_2") return res.status(409).json({ success: false, message: "This record is still in use and cannot be deleted.", requestId: req.id });
  if (["ER_CHECK_CONSTRAINT_VIOLATED", "WARN_DATA_TRUNCATED", "ER_DATA_TOO_LONG"].includes(error.code)) return res.status(400).json({ success: false, message: "One or more submitted values are invalid.", requestId: req.id });

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error(`[${req.id || "unknown"}]`, error.stack || error);

  return res.status(status).json({
    success: false,
    message: status < 500 ? error.message : "An unexpected server error occurred.",
    requestId: req.id,
  });
};
