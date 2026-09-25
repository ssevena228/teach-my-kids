import { api } from "../../services/api.js";

export const getHomepage = () => api.get("/homepage");
export const getAdminHomepage = () => api.get("/homepage/admin");
export const updateHomepage = (content) => api.put("/homepage/admin", content);
export const listAdminReviews = () => api.get("/homepage/admin/reviews");
export const createReview = (form) => api.post("/homepage/admin/reviews", form);
export const updateReview = (id, form) => api.patch(`/homepage/admin/reviews/${id}`, form);
export const deleteReview = (id) => api.delete(`/homepage/admin/reviews/${id}`);
