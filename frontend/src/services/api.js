import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 10000,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  // Let the browser add the multipart boundary for file uploads. Setting a
  // global JSON content type here caused valid PDF files to reach the API empty.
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
      window.dispatchEvent(new CustomEvent("admin-session-expired"));
    }
    return Promise.reject(error);
  },
);

export const getApiError = (error, fallback) => {
  if (error.code === "ECONNABORTED") {
    return "The server took too long to respond. Please try again.";
  }

  if (!error.response) {
    return "Cannot connect to the server. Please make sure the API is running.";
  }

  return error.response.data?.message || fallback;
};
