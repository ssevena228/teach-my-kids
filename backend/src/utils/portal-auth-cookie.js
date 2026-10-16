import { env, isProduction } from "../config/env.js";

const PORTAL_COOKIE_NAME = "portal_session";
const options = { httpOnly: true, sameSite: env.cookieSameSite, secure: isProduction, path: "/" };
export const setPortalCookie = (res, token) => res.cookie(PORTAL_COOKIE_NAME, token, { ...options, maxAge: 60 * 60 * 1000 });
export const clearPortalCookie = (res) => res.clearCookie(PORTAL_COOKIE_NAME, options);
export const readPortalCookie = (req) => {
  for (const cookie of req.headers.cookie?.split(";") || []) {
    const [name, ...value] = cookie.trim().split("=");
    if (name === PORTAL_COOKIE_NAME) return decodeURIComponent(value.join("="));
  }
  return null;
};
