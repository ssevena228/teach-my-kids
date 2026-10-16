import { api } from "../../services/api.js";

const cacheTtlMs = 60_000;
let cachedResponse = null;
let cacheExpiresAt = 0;
let requestInFlight = null;
let revision = 0;

const cacheAndPublish = (response) => {
  revision += 1;
  cachedResponse = response;
  cacheExpiresAt = Date.now() + cacheTtlMs;
  if (typeof window !== "undefined" && response.data?.settings) {
    window.dispatchEvent(new CustomEvent("site-settings-updated", { detail: response.data.settings }));
  }
  return response;
};

export const getSiteSettings = ({ force = false, signal } = {}) => {
  if (!force && cachedResponse && Date.now() < cacheExpiresAt) {
    return Promise.resolve(cachedResponse);
  }

  if (!force && !signal && requestInFlight) return requestInFlight;

  const readRevision = revision;
  const request = api.get("/site-settings", { signal }).then((response) => {
    if (readRevision !== revision && cachedResponse) return cachedResponse;
    cachedResponse = response;
    cacheExpiresAt = Date.now() + cacheTtlMs;
    return response;
  });

  if (force || signal) return request;

  requestInFlight = request.finally(() => {
    requestInFlight = null;
  });
  return requestInFlight;
};

export const updateSiteSettings = async (settings) => {
  const response = await api.put("/site-settings", settings);
  return cacheAndPublish(response);
};

export const updateSiteLogo = async (file) => {
  const form = new FormData();
  form.append("logo", file);
  const response = await api.put("/site-settings/logo", form);
  return cacheAndPublish(response);
};

export const deleteSiteLogo = async () => {
  const response = await api.delete("/site-settings/logo");
  return cacheAndPublish(response);
};
