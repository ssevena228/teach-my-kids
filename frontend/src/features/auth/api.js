import { api } from "../../services/api.js";

export const getSession = () => api.get("/auth/session");
export const login = (credentials) => api.post("/auth/login", credentials);
export const logout = () => api.post("/auth/logout");
export const changePassword = (form) => api.post("/auth/change-password", form);
