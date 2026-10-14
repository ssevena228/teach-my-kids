import { api } from "../../services/api.js";

export const getAboutPage = () => api.get("/about");
export const getAdminAboutPage = () => api.get("/about/admin");
export const updateAboutPage = (content) => api.put("/about/admin", content);
