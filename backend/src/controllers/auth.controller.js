import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { authenticateAdmin, changeAdminPassword } from "../models/admin.model.js";
import { clearAuthCookie, setAuthCookie } from "../utils/auth-cookie.js";

export const login = async (req, res, next) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: "Username and password are required.",
    });
  }

  try {
    const user = await authenticateAdmin(username, password);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password.",
      });
    }

    const token = jwt.sign(user, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
    setAuthCookie(res, token);
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return next(error);
  }
};

export const getSession = (req, res) => {
  res.status(200).json({ success: true, user: req.user });
};

export const changePassword = async (req, res, next) => {
  const currentPassword = String(req.body?.currentPassword || "");
  const newPassword = String(req.body?.newPassword || "");
  const confirmPassword = String(req.body?.confirmPassword || "");

  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "All password fields are required.",
    });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({
      success: false,
      message: "New password must be at least 8 characters.",
    });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "New password and confirmation do not match.",
    });
  }

  try {
    const changed = await changeAdminPassword(
      req.user.username,
      currentPassword,
      newPassword
    );

    if (!changed) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = (req, res) => {
  void req;
  clearAuthCookie(res);
  res.status(200).json({ success: true, message: "Signed out successfully." });
};
