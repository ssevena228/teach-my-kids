import { api } from "../../services/api.js";

export const listClasses = () => api.get("/classes");
export const listAdminClasses = () => api.get("/classes/admin");
export const createClass = (form) => api.post("/classes", form);
export const updateClass = (id, form) => api.put(`/classes/${id}`, form);
export const deleteClass = (id) => api.delete(`/classes/${id}`);
