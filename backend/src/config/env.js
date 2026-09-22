const requireInProduction = (name) => {
  const value = process.env[name];

  if (process.env.NODE_ENV === "production" && !value) {
    throw new Error(`${name} must be configured in production.`);
  }

  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  jwtSecret: requireInProduction("JWT_SECRET") || "development-only-secret-change-me",
  // Admin sessions intentionally expire after one hour.
  jwtExpiresIn: "1h",
  adminUsername: process.env.ADMIN_USERNAME || process.env.Username || "admin",
  adminPassword: process.env.ADMIN_PASSWORD || process.env.Password,
  adminPasswordHash: process.env.ADMIN_PASSWORD_HASH,
};

export const isProduction = env.nodeEnv === "production";

if (!env.adminPassword && !env.adminPasswordHash) {
  console.warn("Admin login is disabled because no admin password is configured.");
}
