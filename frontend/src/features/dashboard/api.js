import { api } from "../../services/api.js";

export const getDashboard = () => api.get("/admin-management/dashboard");
