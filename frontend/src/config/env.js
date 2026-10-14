const trimTrailingSlashes = (value) => value.replace(/\/+$/, "");

const apiBaseUrl = trimTrailingSlashes(import.meta.env.VITE_API_URL || "/api");
const configuredTimeout = Number(import.meta.env.VITE_API_TIMEOUT_MS || 10000);

if (!Number.isFinite(configuredTimeout) || configuredTimeout <= 0) {
  throw new Error("VITE_API_TIMEOUT_MS must be a positive number.");
}

export const runtimeConfig = Object.freeze({
  apiBaseUrl,
  mediaBaseUrl: trimTrailingSlashes(
    import.meta.env.VITE_MEDIA_URL || apiBaseUrl.replace(/\/api$/, ""),
  ),
  apiTimeoutMs: configuredTimeout,
});
