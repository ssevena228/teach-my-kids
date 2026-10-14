import crypto from "node:crypto";

const validRequestId = /^[a-zA-Z0-9._-]{1,100}$/;

export const requestContext = (req, res, next) => {
  const suppliedId = req.get("x-request-id");
  req.id = suppliedId && validRequestId.test(suppliedId) ? suppliedId : crypto.randomUUID();
  res.setHeader("x-request-id", req.id);
  next();
};
