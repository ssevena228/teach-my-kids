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
  if (error.name === "ValidationError") {
    const issue = Object.values(error.errors || {})[0];
    const field = String(issue?.path || "information").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
    return res.status(400).json({ success: false, message: `Please check ${field}: ${issue?.message || "invalid value"}`, requestId: req.id });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ success: false, message: "The selected record or submitted value is invalid.", requestId: req.id });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error(`[${req.id || "unknown"}]`, error.stack || error);

  return res.status(status).json({
    success: false,
    message: status < 500 ? error.message : "An unexpected server error occurred.",
    requestId: req.id,
  });
};
