import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { AcademicClass } from "../models/academic-class.model.js";
import { createClass, listPublicClasses, updateClass } from "./academic-class.controller.js";

const response = () => ({ code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
const next = (error) => { throw error; };

test("public class list only requests active ordered classes", async (t) => {
  const state = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = state; });
  const items = [{ _id: "one", name: "Class 8", sortOrder: 80 }];
  t.mock.method(AcademicClass, "find", (filter) => {
    assert.deepEqual(filter, { isActive: true });
    return { select(fields) { assert.equal(fields, "name sortOrder"); return this; }, sort(order) { assert.deepEqual(order, { sortOrder: 1, name: 1 }); return this; }, async lean() { return items; } };
  });
  const res = response();
  await listPublicClasses({}, res, next);
  assert.deepEqual(res.body.classes, items);
});

test("admin can create and update a normalized class", async (t) => {
  const state = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = state; });
  t.mock.method(AcademicClass, "create", async (data) => ({ ...data, _id: "created" }));
  const created = response();
  await createClass({ body: { name: "  Class   13 ", sortOrder: 130, isActive: true } }, created, next);
  assert.equal(created.code, 201);
  assert.equal(created.body.class.name, "Class 13");
  assert.equal(created.body.class.normalizedName, undefined);

  t.mock.method(AcademicClass, "findByIdAndUpdate", async (id, data, options) => {
    assert.equal(id, "507f1f77bcf86cd799439011");
    assert.equal(data.isActive, false);
    assert.equal(options.runValidators, true);
    return { ...data, _id: id };
  });
  const updated = response();
  await updateClass({ params: { id: "507f1f77bcf86cd799439011" }, body: { name: "Class 13", sortOrder: 130, isActive: false } }, updated, next);
  assert.equal(updated.body.class.isActive, false);
});
