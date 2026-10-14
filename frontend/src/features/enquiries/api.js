import { api } from "../../services/api.js";

export const listEnquiries = (page) => api.get("/homepage/enquiries", { params: { page } });
export const updateEnquiryStatus = (id, status) => api.patch(`/homepage/enquiries/${id}`, { status });
