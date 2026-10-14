import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

export const backendRoot = path.resolve(currentDirectory, "..", "..");
export const uploadsDirectory = path.join(backendRoot, "uploads");
export const resumeDirectory = path.join(uploadsDirectory, "resumes");
export const featuredImageDirectory = path.join(uploadsDirectory, "featured");
export const logoDirectory = path.join(uploadsDirectory, "logos");
