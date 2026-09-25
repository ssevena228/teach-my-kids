export const statusLabel = (options, value) => options.find(([key]) => key === value)?.[1] || value || "—";
