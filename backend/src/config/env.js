import { isLoopbackDatabaseHost } from "./db-ssl.js";

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

if (!["development", "test", "production"].includes(nodeEnv)) {
  throw new Error("NODE_ENV must be development, test, or production.");
}

const readNumber = (name, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) => {
  const rawValue = process.env[name];
  if (rawValue === undefined || rawValue === "") return fallback;
  const value = Number(rawValue);
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${name} must be a number between ${min} and ${max}.`);
  }
  return value;
};

const readTrustProxy = () => {
  const value = process.env.TRUST_PROXY;
  if (value === undefined || value === "") return isProduction ? 1 : false;
  if (value.toLowerCase() === "false") return false;
  const hops = Number(value);
  if (Number.isInteger(hops) && hops >= 0) return hops;
  throw new Error("TRUST_PROXY must be false or a non-negative integer.");
};

const requireInProduction = (name) => {
  const value = process.env[name]?.trim();
  if (isProduction && !value) throw new Error(`${name} must be configured in production.`);
  return value;
};

const clientOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

if (!clientOrigins.length) throw new Error("CLIENT_URL must contain at least one origin.");
if (isProduction && clientOrigins.some((origin) => !origin.startsWith("https://"))) {
  throw new Error("CLIENT_URL must use HTTPS in production.");
}

const jwtSecret = requireInProduction("JWT_SECRET") || "development-only-secret-change-me";
if (isProduction && jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 characters in production.");
}

const googleClientId = requireInProduction("GOOGLE_CLIENT_ID") || process.env.GOOGLE_CLIENT_ID?.trim() || "";
const googleClientSecret = requireInProduction("GOOGLE_CLIENT_SECRET") || process.env.GOOGLE_CLIENT_SECRET?.trim() || "";
const googleRedirectUri = requireInProduction("GOOGLE_REDIRECT_URI") || process.env.GOOGLE_REDIRECT_URI?.trim() || "";
const googleTokenEncryptionKey = requireInProduction("GOOGLE_TOKEN_ENCRYPTION_KEY") || process.env.GOOGLE_TOKEN_ENCRYPTION_KEY?.trim() || "";
if (isProduction && !googleRedirectUri.startsWith("https://")) {
  throw new Error("GOOGLE_REDIRECT_URI must use HTTPS in production.");
}
if (isProduction) {
  const redirect = new URL(googleRedirectUri);
  if (redirect.pathname !== "/api/drive/oauth/callback" || redirect.search || redirect.hash) {
    throw new Error("GOOGLE_REDIRECT_URI must end exactly with /api/drive/oauth/callback.");
  }
}
if (isProduction && googleTokenEncryptionKey.length < 32) {
  throw new Error("GOOGLE_TOKEN_ENCRYPTION_KEY must contain at least 32 characters in production.");
}
if (isProduction && googleTokenEncryptionKey === jwtSecret) {
  throw new Error("GOOGLE_TOKEN_ENCRYPTION_KEY must be different from JWT_SECRET in production.");
}

const cookieSameSite = (process.env.COOKIE_SAME_SITE || "lax").toLowerCase();
if (!["lax", "strict", "none"].includes(cookieSameSite)) {
  throw new Error("COOKIE_SAME_SITE must be lax, strict, or none.");
}
if (!isProduction && cookieSameSite === "none") {
  throw new Error("COOKIE_SAME_SITE=none requires production HTTPS.");
}

const dbHost = process.env.DB_HOST?.trim() || undefined;
const dbSocket = process.env.DB_SOCKET?.trim() || undefined;
if (isProduction && !dbHost && !dbSocket) {
  throw new Error("DB_HOST or DB_SOCKET must be configured in production.");
}
if (isProduction && !dbSocket && !isLoopbackDatabaseHost(dbHost) && process.env.DB_SSL?.trim() !== "true") {
  throw new Error("DB_SSL=true is required for remote production database hosts.");
}

export const env = Object.freeze({
  smtpHost: process.env.SMTP_HOST?.trim(),
  smtpPort: readNumber("SMTP_PORT", 587, { min: 1, max: 65535 }),
  smtpSecure: process.env.SMTP_SECURE === "true",
  smtpUser: process.env.SMTP_USER?.trim(),
  smtpPassword: process.env.SMTP_PASSWORD,
  mailFrom: process.env.MAIL_FROM?.trim(),
  nodeEnv,
  host: process.env.HOST?.trim() || (isProduction ? "127.0.0.1" : "0.0.0.0"),
  port: readNumber("PORT", 5000, { min: 1, max: 65535 }),
  dbHost,
  dbSocket,
  dbPort: readNumber("DB_PORT", 3306, { min: 1, max: 65535 }),
  dbUser: requireInProduction("DB_USER"),
  dbPassword: requireInProduction("DB_PASSWORD"),
  dbName: requireInProduction("DB_NAME"),
  dbSsl: process.env.DB_SSL?.trim(),
  dbSslCa: process.env.DB_SSL_CA?.trim(),
  dbSslCaFile: process.env.DB_SSL_CA_FILE?.trim(),
  dbConnectionLimit: readNumber("DB_CONNECTION_LIMIT", 10, { min: 1, max: 100 }),
  redisUrl: process.env.REDIS_URL?.trim() || undefined,
  clientOrigins,
  jwtSecret,
  jwtExpiresIn: "1h",
  jwtIssuer: process.env.JWT_ISSUER?.trim() || "grow-wing-api",
  jwtAudience: process.env.JWT_AUDIENCE?.trim() || "grow-wing-admin",
  cookieSameSite,
  adminUsername: process.env.ADMIN_USERNAME || process.env.Username || "admin",
  adminPassword: process.env.ADMIN_PASSWORD || process.env.Password,
  adminPasswordHash: process.env.ADMIN_PASSWORD_HASH,
  trustProxy: readTrustProxy(),
  bodyLimit: process.env.BODY_LIMIT || "1mb",
  googleClientId,
  googleClientSecret,
  googleRedirectUri,
  googleTokenEncryptionKey,
  shutdownTimeoutMs: readNumber("SHUTDOWN_TIMEOUT_MS", 10000, { min: 1000, max: 60000 }),
});

export { isProduction };

if (!env.adminPassword && !env.adminPasswordHash && nodeEnv !== "test") {
  console.warn("Admin login is disabled because no admin password is configured.");
}
