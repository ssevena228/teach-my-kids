import { api } from "../../services/api.js";

export const getFeaturedProfiles = () => api.get("/featured-profiles");
export const getAdminFeaturedProfiles = () => api.get("/featured-profiles/admin");
export const createFeaturedProfile = (form) => api.post("/featured-profiles", form);
export const updateFeaturedProfile = (id, form) => api.put(`/featured-profiles/${id}`, form);
export const deleteFeaturedProfile = (id) => api.delete(`/featured-profiles/${id}`);
