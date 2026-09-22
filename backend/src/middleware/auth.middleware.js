import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { readAuthCookie } from "../utils/auth-cookie.js";

export const requireAdmin = (req, res, next) => {
  const token = readAuthCookie(req);

  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication required." });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);

    if (payload.role !== "admin") {
      return res.status(403).json({ success: false, message: "Admin access required." });
    }

    req.user = { username: payload.username, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Your session has expired." });
  }
};
