import { api } from "../../services/api.js";

export const listSubjects = () => api.get("/subjects");
export const listAdminSubjects = () => api.get("/subjects/admin");
export const createSubject = (form) => api.post("/subjects", form);
export const updateSubject = (id, form) => api.put(`/subjects/${id}`, form);
export const deleteSubject = (id) => api.delete(`/subjects/${id}`);
