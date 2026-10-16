import assert from "node:assert/strict";
import test from "node:test";
import { normalizeAcademicClassPayload, validateAcademicClassPayload } from "./academic-class.controller.js";

test("academic class payloads are normalized without an ORM", () => {
  const value = normalizeAcademicClassPayload({ name: "  Class   13 ", sortOrder: "130", isActive: "false" });
  assert.deepEqual(value, { name: "Class 13", normalizedName: "class 13", sortOrder: 130, isActive: false });
  assert.equal(validateAcademicClassPayload(value), null);
});

test("academic class validation preserves catalog limits", () => {
  assert.match(validateAcademicClassPayload(normalizeAcademicClassPayload({ name: "x" })), /between 2 and 60/i);
  assert.match(validateAcademicClassPayload(normalizeAcademicClassPayload({ name: "Class 13", sortOrder: "1.5" })), /whole number/i);
});
