import { api } from "../../services/api.js";

export const listPublicVacancies = () => api.get("/vacancies/public");
export const listAdminVacancies = () => api.get("/vacancies/admin");
export const createVacancy = (form) => api.post("/vacancies", form);
export const updateVacancy = (id, form) => api.put(`/vacancies/${id}`, form);
export const deleteVacancy = (id) => api.delete(`/vacancies/${id}`);
