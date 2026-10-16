import { api } from "../../services/api.js";

export const listTutors = (config) => api.get("/registrations/teachers", config);
export const registerTutor = (form) => api.post("/registrations/teachers", form);
export const createTutor = (form) => api.post("/registrations/admin/teachers", form);
export const updateTutor = (id, form) => api.put(`/admin-management/tutors/${id}`, form);
export const getTutor = (id, config) => api.get(`/admin-management/tutors/${id}`, config);
export const updateTutorStatus = (id, form) => api.patch(`/admin-management/tutors/${id}/status`, form);
export const deleteTutor = (id) => api.delete(`/admin-management/tutors/${id}`);
export const listTutorOptions = (config) => api.get("/admin-management/tutors/options", config);
export const downloadTutorResume = (id) => api.get(`/registrations/teachers/${id}/resume`, { responseType: "blob" });
export const viewTutorResume = (id) => api.get(`/registrations/teachers/${id}/resume/view`, { responseType: "blob" });

export const restoreTutor = (id) => api.post(`/admin-management/tutors/${id}/restore`);

export const permanentlyDeleteTutor = (id, confirmation) => api.delete(`/admin-management/tutors/${id}/permanent`, { data: { confirmation } });
