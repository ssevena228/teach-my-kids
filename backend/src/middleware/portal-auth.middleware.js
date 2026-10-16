import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { findActivePortalSession } from "../models/portal-account.model.js";
import { readPortalCookie } from "../utils/portal-auth-cookie.js";

export const requirePortalUser = async (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  const token = readPortalCookie(req);
  if (!token) return res.status(401).json({ success: false, message: "Authentication required." });
  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"], issuer: env.jwtIssuer, audience: `${env.jwtAudience}-portal` });
    const user = await findActivePortalSession(payload.accountId, payload.tokenVersion);
    if (!user || user.role !== payload.role) return res.status(401).json({ success: false, message: "Your portal session is no longer active." });
    req.portalUser = user;
    return next();
  } catch (error) {
    if (error.status) return next(error);
    return res.status(401).json({ success: false, message: "Your session has expired." });
  }
};

export const requirePortalRole = (role) => (req, res, next) => req.portalUser?.role === role
  ? next()
  : res.status(403).json({ success: false, message: `${role === "teacher" ? "Teacher" : "Student"} access required.` });
