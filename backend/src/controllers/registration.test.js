import assert from "node:assert/strict";
import test from "node:test";
import { commonValidation } from "./registration.controller.js";
import { LEAD_SOURCES, STUDENT_STATUSES, TUTOR_AVAILABILITY_STATUSES, TUTOR_VERIFICATION_STATUSES } from "../models/registration.model.js";

test("registration contact validation is preserved before SQL writes", () => {
  assert.equal(commonValidation({ name: "Aman Kumar", phone: "9876543210", email: "aman@example.com" }), null);
  assert.match(commonValidation({ name: "A", phone: "9876543210", email: "aman@example.com" }), /full name/i);
  assert.match(commonValidation({ name: "Aman", phone: "123", email: "aman@example.com" }), /mobile/i);
  assert.match(commonValidation({ name: "Aman", phone: "9876543210", email: "bad" }), /email/i);
});

test("workflow enums retain all public and admin states", () => {
  assert.ok(STUDENT_STATUSES.includes("tuition_started"));
  assert.ok(TUTOR_VERIFICATION_STATUSES.includes("suspended"));
  assert.ok(TUTOR_AVAILABILITY_STATUSES.includes("partially_available"));
  assert.ok(LEAD_SOURCES.includes("whatsapp"));
});
