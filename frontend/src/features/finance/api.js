import { api } from "../../services/api.js";
const base = "/finance";
export const getFinanceOverview = (month, config) => api.get(`${base}/overview`, { ...config, params: { month } });
export const listFinanceRecords = (view, params, config) => api.get(`${base}/${view === "students" ? "parties/student" : view === "teachers" ? "parties/teacher" : view}`, { ...config, params });
export const getFinanceLedger = (role, id, config) => api.get(`${base}/${role === "student" ? "students" : "teachers"}/${id}`, config);
export const getFinanceBill = (id, config) => api.get(`${base}/bills/${id}`, config);
export const previewFinanceBill = (body, config) => api.post(`${base}/bills/preview`, body, config);
export const createFinanceBill = (body) => api.post(`${base}/bills`, body);
export const issueFinanceBill = (id) => api.post(`${base}/bills/${id}/issue`, {});
export const voidFinanceBill = (id, body) => api.post(`${base}/bills/${id}/void`, body);
export const adjustFinanceBill = (id, body) => api.post(`${base}/bills/${id}/adjustments`, body);
export const recordFinanceReceipt = (body) => api.post(`${base}/receipts`, body);
export const recordFinancePayout = (id, body) => api.post(`${base}/bills/${id}/payouts`, body);
export const saveFinanceSettings = (id, body) => api.put(`${base}/students/${id}/settings`, body);
export const applyFinanceAdvance = (id) => api.post(`${base}/students/${id}/apply-advance`, {});
export const getFinanceTransaction = (type, id, config) => api.get(`${base}/transactions/${type}/${id}`, config);
export const reverseFinanceTransaction = (type, id, body) => api.post(`${base}/transactions/${type}/${id}/reverse`, body);

export const editFinanceBill = (id, body) => api.patch(`${base}/bills/${id}`, body);
export const editFinanceTransaction = (kind, id, body) => api.patch(`${base}/transactions/${kind}/${id}`, body);

export const deleteStudentFinance = (id, body) => api.post(`${base}/students/${id}/delete`, body);

export const deleteTeacherFinance = (id, body) => api.post(`${base}/teachers/${id}/delete`, body);
