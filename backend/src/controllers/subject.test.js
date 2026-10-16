import assert from "node:assert/strict";
import test from "node:test";
import { createSubjectSlug } from "../models/subject.model.js";
import { normalizeSubjectPayload, validateSubjectPayload } from "./subject.controller.js";

test("subject slugs remain stable for names and unicode text", () => {
  assert.equal(createSubjectSlug("Computer Science"), "computer-science");
  assert.equal(createSubjectSlug("  Environmental Studies (EVS)  "), "environmental-studies-evs");
  assert.equal(createSubjectSlug("हिंदी भाषा"), "हिंदी-भाषा");
});

test("subject payloads are normalized and validated before SQL", () => {
  const value = normalizeSubjectPayload({ name: "  Data   Science ", icon: "DS", sortOrder: "30", isActive: "false" });
  assert.equal(value.name, "Data Science");
  assert.equal(value.normalizedName, "data science");
  assert.equal(value.slug, "data-science");
  assert.equal(value.isActive, false);
  assert.equal(validateSubjectPayload(value), null);
});
