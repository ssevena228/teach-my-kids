import assert from "node:assert/strict";
import fs from "node:fs/promises";
import test from "node:test";
import mongoose from "mongoose";
import { createStudentRegistration, createTeacherRegistration } from "./registration.controller.js";

const response = () => ({
  code: 200,
  status(code) { this.code = code; return this; },
  json(body) { this.body = body; return this; },
});
const next = (error) => { throw error; };

test("public student registration requires contact consent before database work", async (t) => {
  const state = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = state; });

  const res = response();
  await createStudentRegistration({ body: {} }, res, next);

  assert.equal(res.code, 400);
  assert.match(res.body.message, /agree to be contacted/i);
});

test("public teacher registration removes an uploaded resume when consent is missing", async (t) => {
  const state = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = state; });

  let removedPath = "";
  t.mock.method(fs, "unlink", async (filePath) => { removedPath = filePath; });
  const file = { path: "/tmp/untrusted-resume.pdf" };
  const res = response();

  await createTeacherRegistration({ body: {}, file }, res, next);

  assert.equal(res.code, 400);
  assert.match(res.body.message, /agree to be contacted/i);
  assert.equal(removedPath, file.path);
});
