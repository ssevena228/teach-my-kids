import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { Subject, createSubjectSlug } from "../models/subject.model.js";
import { createSubject, listPublicSubjects, updateSubject } from "./subject.controller.js";

const response = () => ({ code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
const next = (error) => { throw error; };

test("subject slugs are stable for names and unicode text", () => {
  assert.equal(createSubjectSlug("Computer Science"), "computer-science");
  assert.equal(createSubjectSlug("  Environmental Studies (EVS)  "), "environmental-studies-evs");
  assert.equal(createSubjectSlug("हिंदी भाषा"), "हिंदी-भाषा");
});

test("public subject list only requests active ordered subjects", async (t) => {
  const state = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = state; });
  const items = [{ _id: "one", name: "Science", slug: "science", icon: "⚗", sortOrder: 10 }];
  t.mock.method(Subject, "find", (filter) => {
    assert.deepEqual(filter, { isActive: true });
    return { select(fields) { assert.equal(fields, "name slug icon description sortOrder"); return this; }, sort(order) { assert.deepEqual(order, { sortOrder: 1, name: 1 }); return this; }, async lean() { return items; } };
  });
  const res = response();
  await listPublicSubjects({}, res, next);
  assert.deepEqual(res.body.subjects, items);
});

test("admin can create and update a normalized subject", async (t) => {
  const state = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = state; });
  t.mock.method(Subject, "create", async (data) => ({ ...data, _id: "created" }));
  const created = response();
  await createSubject({ body: { name: "  Data   Science ", icon: "DS", sortOrder: 30, isActive: true } }, created, next);
  assert.equal(created.code, 201);
  assert.equal(created.body.subject.name, "Data Science");
  assert.equal(created.body.subject.normalizedName, undefined);
  assert.equal(created.body.subject.slug, "data-science");

  t.mock.method(Subject, "findByIdAndUpdate", async (id, data, options) => {
    assert.equal(id, "507f1f77bcf86cd799439011");
    assert.equal(data.isActive, false);
    assert.equal(options.runValidators, true);
    return { ...data, _id: id };
  });
  const updated = response();
  await updateSubject({ params: { id: "507f1f77bcf86cd799439011" }, body: { name: "Data Science", icon: "DS", sortOrder: 30, isActive: false } }, updated, next);
  assert.equal(updated.body.subject.isActive, false);
});
