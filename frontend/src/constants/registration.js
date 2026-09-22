export const studentStatuses = [
  ["new", "New"], ["contacted", "Contacted"], ["tutor_shortlisting", "Tutor Shortlisting"],
  ["teacher_assigned", "Teacher Assigned"], ["demo_scheduled", "Demo Scheduled"],
  ["demo_completed", "Demo Completed"], ["follow_up", "Follow-up"],
  ["interested", "Interested"], ["tuition_started", "Tuition Started"],
  ["on_hold", "On Hold"], ["not_interested", "Not Interested"], ["closed", "Closed"],
];

export const verificationStatuses = [
  ["pending_review", "Pending Review"], ["verified", "Verified"],
  ["rejected", "Rejected"], ["suspended", "Suspended"],
];

export const availabilityStatuses = [
  ["available", "Available"], ["partially_available", "Partially Available"],
  ["fully_occupied", "Fully Occupied"], ["temporarily_unavailable", "Temporarily Unavailable"],
  ["inactive", "Inactive"],
];

export const leadSources = [
  ["phone", "Phone Call"], ["whatsapp", "WhatsApp"], ["walk_in", "Walk-in"],
  ["referral", "Referral"], ["website", "Website"], ["other", "Other"],
];

export const statusLabel = (options, value) => options.find(([key]) => key === value)?.[1] || value || "—";
