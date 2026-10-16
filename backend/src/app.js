import financialManagementRoutes from "./routes/financial-management.routes.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.routes.js";
import registrationRoutes from "./routes/registration.routes.js";
import siteSettingsRoutes from "./routes/site-settings.routes.js";
import adminManagementRoutes from "./routes/admin-management.routes.js";
import featuredProfileRoutes from "./routes/featured-profile.routes.js";
import vacancyRoutes from "./routes/vacancy.routes.js";
import homepageRoutes from "./routes/homepage.routes.js";
import subjectRoutes from "./routes/subject.routes.js";
import academicClassRoutes from "./routes/academic-class.routes.js";
import aboutPageRoutes from "./routes/about-page.routes.js";
import healthRoutes from "./routes/health.routes.js";
import driveRoutes from "./routes/drive.routes.js";
import portalRoutes from "./routes/portal.routes.js";
import { streamDriveMedia } from "./controllers/drive.controller.js";
import { env, isProduction } from "./config/env.js";
import { uploadsDirectory } from "./config/paths.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";
import { requestContext } from "./middleware/request-context.middleware.js";

const app = express();

app.disable("x-powered-by");
if (env.trustProxy !== false) app.set("trust proxy", env.trustProxy);

app.use(requestContext);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }
      const error = new Error("Origin is not allowed.");
      error.status = 403;
      return callback(error);
    },
    credentials: true,
    exposedHeaders: ["x-request-id"],
  }),
);

app.use(express.json({ limit: env.bodyLimit }));
app.use(express.urlencoded({ extended: true, limit: env.bodyLimit }));
// Resumes are private and must only use authenticated controller routes.
app.use("/uploads/resumes", (req, res) => res.status(404).json({ success: false, message: "File not found." }));
app.use(
  "/uploads",
  express.static(uploadsDirectory, {
    fallthrough: true,
    index: false,
    maxAge: isProduction ? "7d" : 0,
  }),
);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 500,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later.",
  },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many sign-in attempts. Please try again in 15 minutes.",
  },
});

app.use("/api/health", healthRoutes);
app.use("/api", limiter);
app.get("/api/drive-media/:fileId", streamDriveMedia);

app.use("/api/auth/login", loginLimiter);
app.use("/api/portal/auth/login", loginLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api/site-settings", siteSettingsRoutes);
app.use("/api/admin-management", adminManagementRoutes);
app.use("/api/finance", financialManagementRoutes);
app.use("/api/featured-profiles", featuredProfileRoutes);
app.use("/api/vacancies", vacancyRoutes);
app.use("/api/homepage", homepageRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/classes", academicClassRoutes);
app.use("/api/about", aboutPageRoutes);
app.use("/api/drive", driveRoutes);
app.use("/api/portal", portalRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
