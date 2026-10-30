import { isIP } from "node:net";
import { readFileSync } from "node:fs";

export const isLoopbackDatabaseHost = (host) => {
  const normalizedHost = String(host || "").trim().toLowerCase();
  if (normalizedHost === "localhost" || normalizedHost === "::1") return true;
  return isIP(normalizedHost) === 4 && normalizedHost.split(".")[0] === "127";
};

export const databaseSslOptions = ({ enabled, ca, caFile }, readFile = readFileSync) => {
  if (enabled !== undefined && enabled !== "" && !["true", "false"].includes(enabled)) throw new Error("DB_SSL must be true or false.");
  if (enabled !== "true") {
    if (ca || caFile) throw new Error("Set DB_SSL=true when configuring a database CA certificate.");
    return undefined;
  }
  if (ca && caFile) throw new Error("Configure either DB_SSL_CA or DB_SSL_CA_FILE, not both.");
  const certificate = caFile ? readFile(caFile, "utf8") : ca?.replace(/\\n/g, "\n");
  if (certificate && (!certificate.includes("-----BEGIN CERTIFICATE-----") || !certificate.includes("-----END CERTIFICATE-----"))) throw new Error("The database CA must contain a PEM certificate.");
  return { rejectUnauthorized: true, verifyIdentity: true, minVersion: "TLSv1.2", ...(certificate ? { ca: certificate } : {}) };
};
