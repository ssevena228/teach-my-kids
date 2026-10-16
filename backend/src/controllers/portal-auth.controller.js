import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { activatePortalAccount, authenticatePortalAccount, changePortalPassword } from "../models/portal-account.model.js";
import { clearPortalCookie, setPortalCookie } from "../utils/portal-auth-cookie.js";

const strongPassword = (value) => value.length >= 10 && value.length <= 128 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value);
const publicUser = ({ id, loginId, role, name }) => ({ id, loginId, role, name });
const issueSession = (res, user) => {
  const token = jwt.sign({ accountId: user.id, role: user.role, tokenVersion: user.tokenVersion }, env.jwtSecret, {
    algorithm: "HS256", audience: `${env.jwtAudience}-portal`, expiresIn: env.jwtExpiresIn, issuer: env.jwtIssuer, subject: user.id,
  });
  setPortalCookie(res, token);
};

export const portalLogin = async (req, res, next) => {
  const identifier = String(req.body?.identifier || "").trim();
  const password = String(req.body?.password || "");
  const role = String(req.body?.role || "").trim().toLowerCase();
  if (!identifier || !password || identifier.length > 254 || password.length > 128) return res.status(400).json({ success: false, message: "Login ID/email and password are required." });
  if (role && !["student", "teacher"].includes(role)) return res.status(400).json({ success: false, message: "Please select a valid portal role." });
  try {
    const user = await authenticatePortalAccount(identifier, password, role || null);
    if (!user || user.denied) return res.status(401).json({ success: false, message: "Invalid credentials or portal access is unavailable." });
    issueSession(res, user);
    return res.json({ success: true, user: publicUser(user) });
  } catch (error) { return next(error); }
};

export const activatePortal = async (req, res, next) => {
  const token = String(req.body?.token || "");
  const password = String(req.body?.password || "");
  const confirmPassword = String(req.body?.confirmPassword || "");
  if (!token || !strongPassword(password)) return res.status(400).json({ success: false, message: "Use a 10–128 character password with uppercase, lowercase and a number." });
  if (password !== confirmPassword) return res.status(400).json({ success: false, message: "Passwords do not match." });
  try {
    const account = await activatePortalAccount(token, password);
    if (!account) return res.status(400).json({ success: false, message: "This activation link is invalid or has expired." });
    return res.json({ success: true, message: "Password created. You can now sign in.", loginId: account.loginId });
  } catch (error) { return next(error); }
};

export const portalSession = (req, res) => res.json({ success: true, user: publicUser(req.portalUser) });
export const portalLogout = (req, res) => { void req; clearPortalCookie(res); return res.json({ success: true, message: "Signed out successfully." }); };
export const updatePortalPassword = async (req, res, next) => {
  const currentPassword = String(req.body?.currentPassword || ""); const password = String(req.body?.password || ""); const confirmPassword = String(req.body?.confirmPassword || "");
  if (!strongPassword(password)) return res.status(400).json({ success: false, message: "Use a 10–128 character password with uppercase, lowercase and a number." });
  if (password !== confirmPassword) return res.status(400).json({ success: false, message: "Passwords do not match." });
  try {
    if (!(await changePortalPassword(req.portalUser.id, currentPassword, password))) return res.status(401).json({ success: false, message: "Current password is incorrect." });
    clearPortalCookie(res);
    return res.json({ success: true, message: "Password changed. Please sign in again." });
  } catch (error) { return next(error); }
};
