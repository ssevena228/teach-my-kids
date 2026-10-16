import assert from "node:assert/strict";
import test from "node:test";
import { normalizeFeaturedProfilePayload, validateFeaturedProfilePayload } from "./featured-profile.controller.js";

test("legacy teacher payloads remain valid without a linked registration", () => {
  const value = normalizeFeaturedProfilePayload({ type: "teacher", name: "Original profile", qualification: "B.Ed", subjects: "Maths, English", experience: "3", isActive: "true", consentConfirmed: "true", sortOrder: "2" });
  assert.equal(value.teacherId, undefined);
  assert.deepEqual(value.subjects, ["Maths", "English"]);
  assert.equal(validateFeaturedProfilePayload(value), null);
});

test("student profiles discard teacher-only fields", () => {
  const value = normalizeFeaturedProfilePayload({ type: "student", name: "Student", school: "School", classGrade: "10", achievement: "Improved", consentConfirmed: "true", subjects: "Maths", teacherId: "507f1f77bcf86cd799439011" });
  assert.equal(value.teacherId, null);
  assert.deepEqual(value.subjects, []);
  assert.equal(validateFeaturedProfilePayload(value), null);
});

test("specialists keep manual details and discard registration links", () => {
  const value = normalizeFeaturedProfilePayload({ type: "specialist", teacherId: "507f1f77bcf86cd799439011", name: "Specialist", qualification: "B.Ed", subjects: "Mathematics, Science", experience: "5", consentConfirmed: "true", locations: "Lucknow" });
  assert.equal(value.teacherId, null);
  assert.equal(value.name, "Specialist");
  assert.deepEqual(value.locations, ["Lucknow"]);
  assert.equal(validateFeaturedProfilePayload(value), null);
});

test("active profiles require publication consent but drafts can be saved", () => {
  const profile = normalizeFeaturedProfilePayload({ type: "student", name: "Student", school: "School", classGrade: "1", achievement: "Progress", consentConfirmed: false });
  assert.match(validateFeaturedProfilePayload(profile), /permission/);
  assert.equal(validateFeaturedProfilePayload({ ...profile, isActive: false }), null);
});
