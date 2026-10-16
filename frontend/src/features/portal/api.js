import { api } from "../../services/api.js";

export const portalLogin = (credentials) => api.post("/portal/auth/login", credentials);
export const activatePortal = (form) => api.post("/portal/auth/activate", form);
export const getPortalSession = () => api.get("/portal/auth/session");
export const portalLogout = () => api.post("/portal/auth/logout");
export const getPortalDashboard = (config) => api.get("/portal/dashboard", config);
export const changePortalPassword = (form) => api.post("/portal/auth/change-password", form);
export const listPortalNotifications = () => api.get("/portal/notifications");
export const markPortalNotificationRead = (id) => api.patch(`/portal/notifications/${id}/read`);
export const markAllPortalNotificationsRead = () => api.patch("/portal/notifications/read-all");
export const getPortalAccess = (role, profileId, config) => api.get(`/admin-management/portal-access/${role}/${profileId}`, config);
export const invitePortalUser = (role, profileId) => api.post("/admin-management/portal-access/invite", { role, profileId });
export const updatePortalAccess = (role, profileId, status) => api.patch("/admin-management/portal-access", { role, profileId, status });

export const updateTeacherAvailability = (availabilityStatus) => api.patch("/portal/teacher/availability", { availabilityStatus });
