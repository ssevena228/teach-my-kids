import { updateTeacherAvailabilityRecord } from "../models/registration.model.js";

// Inactive is controlled by administrators; teachers manage their teaching capacity.
const SELF_SERVICE_AVAILABILITY_STATUSES = ["available", "partially_available", "fully_occupied", "temporarily_unavailable"];

export const changeTeacherAvailability = async (teacherId, availabilityStatus, changedBy) => {
  if (!SELF_SERVICE_AVAILABILITY_STATUSES.includes(availabilityStatus)) {
    const error = new Error("Please select a valid availability status.");
    error.status = 400;
    throw error;
  }
  return updateTeacherAvailabilityRecord(teacherId, availabilityStatus, changedBy);
};
