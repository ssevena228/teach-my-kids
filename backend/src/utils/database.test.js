import assert from "node:assert/strict";
import test from "node:test";
import { isValidId, newId } from "./database.js";

test("SQL IDs preserve the existing Mongo-compatible API shape", () => {
  const id = newId();
  assert.match(id, /^[a-f\d]{24}$/);
  assert.equal(isValidId(id), true);
  assert.equal(isValidId("12"), false);
});
