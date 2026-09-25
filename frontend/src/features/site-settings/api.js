import { api } from "../../services/api.js";

export const getSiteSettings = () => api.get("/site-settings");
export const updateSiteSettings = (settings) => api.put("/site-settings", settings);
