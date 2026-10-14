import { api } from "../../services/api.js";

export const getDriveStatus = () => api.get("/drive/status");
export const getDriveConnectUrl = () => api.get("/drive/connect-url");
export const disconnectDrive = () => api.delete("/drive/connection");
