import { api } from "../../services/api.js";

export const listNotifications = () => api.get("/admin-management/notifications");
export const markNotificationRead = (id) => api.patch(`/admin-management/notifications/${id}/read`);
export const markAllNotificationsRead = () => api.patch("/admin-management/notifications/read-all");
