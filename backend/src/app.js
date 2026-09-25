import express from "express";
import path from "node:path";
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
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: env.clientUrl.split(",").map((origin) => origin.trim()),
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.resolve("uploads")));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 500,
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

app.use("/api", limiter);

app.use("/api/auth/login", loginLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api/site-settings", siteSettingsRoutes);
app.use("/api/admin-management", adminManagementRoutes);
app.use("/api/featured-profiles", featuredProfileRoutes);
app.use("/api/vacancies", vacancyRoutes);
app.use("/api/homepage", homepageRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/classes", academicClassRoutes);

app.get("/api/health", (req, res) => {
  void req;
  res.status(200).json({
    success: true,
    message: "Tuition Platform API is running",
  });
});

app.use(notFound);
app.use(errorHandler);

export default app;
