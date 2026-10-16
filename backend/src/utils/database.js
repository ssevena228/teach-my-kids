import crypto from "node:crypto";

export const newId = () => crypto.randomBytes(12).toString("hex");

export const isValidId = (value) => /^[a-f\d]{24}$/i.test(String(value || ""));

export const booleanValue = (value) => Boolean(Number(value));

export const duplicateEntry = (error) => error?.code === "ER_DUP_ENTRY";
