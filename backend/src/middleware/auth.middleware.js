import { getAdminSessionVersion } from "../models/admin.model.js";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { readAuthCookie } from "../utils/auth-cookie.js";

export const requireAdmin = async (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  let token;
  try { token = readAuthCookie(req); } catch { return res.status(401).json({ success: false, message: "Invalid session." }); }

  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication required." });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
      issuer: env.jwtIssuer,
      audience: env.jwtAudience,
    });

    if (payload.role !== "admin" || typeof payload.username !== "string") {
      return res.status(403).json({ success: false, message: "Admin access required." });
    }

    const version = await getAdminSessionVersion(payload.username);
    if (version === undefined || payload.tokenVersion !== version) return res.status(401).json({ success: false, message: "Please sign in again." });
    req.user = { username: payload.username, role: payload.role };
    return next();
  } catch (error) {
    if (error.status) return next(error);
    return res.status(401).json({ success: false, message: "Your session has expired." });
  }
};
