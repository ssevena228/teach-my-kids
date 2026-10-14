import { runtimeConfig } from "../config/env.js";

const absoluteUrl = /^(?:https?:|data:|blob:)/i;

export const imageUrl = (value) => {
  if (!value || absoluteUrl.test(value)) return value || "";
  const path = value.startsWith("/") ? value : `/${value}`;
  return `${runtimeConfig.mediaBaseUrl}${path}`;
};
