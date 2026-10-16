import axios from "axios";
import { runtimeConfig } from "../config/env.js";

export const api = axios.create({
  baseURL: runtimeConfig.apiBaseUrl,
  timeout: runtimeConfig.apiTimeoutMs,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  } else if (!config.headers["Content-Type"]) {
    config.headers["Content-Type"] = "application/json";
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes("/auth/login");
    const isSessionCheck = error.config?.url?.includes("/auth/session");
    if (error.response?.status === 401 && !isLoginRequest && !isSessionCheck && typeof window !== "undefined") {
      const eventName = error.config?.url?.startsWith("/portal/") ? "portal-session-expired" : "admin-session-expired";
      window.dispatchEvent(new CustomEvent(eventName));
    }
    return Promise.reject(error);
  },
);

export const getApiError = (error, fallback) => {
  if (error.code === "ECONNABORTED") {
    return "The server took too long to respond. Please try again.";
  }

  if (!error.response) {
    return "Cannot connect to the service. Please check your connection and try again.";
  }

  return error.response.data?.message || fallback;
};
