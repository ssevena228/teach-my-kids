import { api } from "../../services/api.js";

export const listStudents = (config) => api.get("/registrations/students", config);
export const registerStudent = (form) => api.post("/registrations/students", form);
export const createStudent = (form) => api.post("/registrations/admin/students", form);
export const updateStudent = (id, form) => api.put(`/admin-management/students/${id}`, form);
export const getStudent = (id, config) => api.get(`/admin-management/students/${id}`, config);
export const updateStudentStatus = (id, form) => api.patch(`/admin-management/students/${id}/status`, form);
export const deleteStudent = (id) => api.delete(`/admin-management/students/${id}`);
export const createAssignment = (form) => api.post("/admin-management/assignments", form);
export const reassignStudent = (assignmentId, form) => api.post(`/admin-management/assignments/${assignmentId}/reassign`, form);

export const calculateAssignmentFinance = (form, config) => api.post("/admin-management/assignments/calculate-finance", form, config);

export const restoreStudent = (id) => api.post(`/admin-management/students/${id}/restore`);

export const permanentlyDeleteStudent = (id, confirmation) => api.delete(`/admin-management/students/${id}/permanent`, { data: { confirmation } });
