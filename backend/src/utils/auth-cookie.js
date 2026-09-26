import { isProduction } from "../config/env.js";

export const AUTH_COOKIE_NAME = "admin_session";

const cookieOptions = {
  httpOnly: true,
  sameSite: isProduction ? "none" : "lax",
  secure: isProduction,
  path: "/",
};

export const setAuthCookie = (res, token) => {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: 60 * 60 * 1000,
  });
};

export const clearAuthCookie = (res) => {
  res.clearCookie(AUTH_COOKIE_NAME, cookieOptions);
};

export const readAuthCookie = (req) => {
  const cookies = req.headers.cookie?.split(";") || [];

  for (const cookie of cookies) {
    const [name, ...value] = cookie.trim().split("=");
    if (name === AUTH_COOKIE_NAME) return decodeURIComponent(value.join("="));
  }

  return null;
};
