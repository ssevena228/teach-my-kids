import assert from "node:assert/strict";
import test from "node:test";
import { normalizeReview, reviewError } from "../controllers/homepage.controller.js";

test("homepage reviews require required fields and whole-star ratings", () => {
  assert.equal(reviewError(normalizeReview({ name: "Parent", classGrade: "Class 8", review: "Helpful lessons", rating: 5 })), null);
  for (const change of [{ name: "" }, { review: "" }, { rating: 6 }, { rating: 4.5 }]) {
    assert.ok(reviewError(normalizeReview({ name: "Parent", classGrade: "Class 8", review: "Helpful lessons", rating: 5, ...change })));
  }
});
