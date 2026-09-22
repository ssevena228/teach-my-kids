export const notFound = (req, res) => {
  void req;
  res.status(404).json({ success: false, message: "Route not found." });
};

export const errorHandler = (error, req, res, next) => {
  void req;
  void next;
  console.error(error.stack || error);
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ success: false, message: "Resume must be 5 MB or smaller." });
  }
  if (error.name === "MulterError" || error.message === "Resume must be a valid PDF or DOCX file.") {
    return res.status(400).json({ success: false, message: error.message });
  }
  if (error.name === "ValidationError") {
    const issue = Object.values(error.errors || {})[0];
    const field = String(issue?.path || "information").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
    return res.status(400).json({ success: false, message: `Please check ${field}: ${issue?.message || "invalid value"}` });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ success: false, message: "The selected record or submitted value is invalid." });
  }
  res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : "An unexpected server error occurred.",
  });
};
