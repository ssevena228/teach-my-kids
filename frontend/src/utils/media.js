export const imageUrl = (value) => value ? `${(import.meta.env.VITE_API_URL || "/api").replace(/\/api\/?$/, "")}${value}` : "";
