import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { FeaturedProfile } from "../models/featured-profile.model.js";
import { listPublicFeaturedProfiles, createFeaturedProfile, updateFeaturedProfile } from "./featured-profile.controller.js";

const response = () => ({ code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
const next = (error) => { throw error; };

test("legacy featured profiles remain public without new verification or consent metadata", async (t) => {
  const state = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = state; });
  const teacher = { _id: "teacher-old", type: "teacher", name: "Existing teacher", qualification: "M.Sc", subjects: ["Maths"], experience: 0, imageUrl: "/uploads/featured/old.jpg", galleryImages: ["/uploads/featured/side.jpg"] };
  const student = { _id: "student-old", type: "student", name: "Existing topper", school: "School", classGrade: "10", achievement: "Improved mathematics score", imageUrl: "/uploads/featured/student.jpg" };
  const specialist = { ...teacher, _id: "math-specialist", type: "specialist", subjects: ["Mathematics"] };
  const verified = { ...teacher, _id: "linked", teacherId: { verificationStatus: "verified", preferredLocations: ["Lucknow"], deletedAt: null } };
  const suspended = { ...teacher, _id: "suspended", teacherId: { verificationStatus: "suspended", preferredLocations: [], deletedAt: null } };
  const deleted = { ...teacher, _id: "deleted", teacherId: { verificationStatus: "verified", deletedAt: new Date() } };
  t.mock.method(FeaturedProfile, "find", (filter) => {
    assert.deepEqual(filter, { isActive: true });
    return { populate() { return this; }, sort(order) { assert.deepEqual(order, { type: 1, sortOrder: 1, createdAt: -1 }); return this; }, async lean() { return [teacher, student, specialist, verified, suspended, deleted]; } };
  });
  const res = response();
  await listPublicFeaturedProfiles({}, res, next);
  assert.equal(res.body.teachers.length, 4);
  assert.equal(res.body.students.length, 1);
  assert.equal(res.body.specialists.length, 1);
  assert.deepEqual(res.body.specialists[0].subjects, ["Mathematics"]);
  assert.equal(res.body.teachers[0].experience, 0);
  assert.equal(res.body.teachers[0].imageUrl, teacher.imageUrl);
  assert.deepEqual(res.body.teachers[0].galleryImages, teacher.galleryImages);
  assert.equal(res.body.teachers[0].qualification, teacher.qualification);
  assert.equal(res.body.students[0].achievement, student.achievement);
  assert.equal(res.body.students[0].imageUrl, student.imageUrl);
  assert.equal(res.body.teachers[0].verified, false);
  assert.equal(res.body.teachers[1].verified, true);
  assert.deepEqual(res.body.teachers[1].locations, ["Lucknow"]);
  assert.equal(res.body.teachers[2].verified, false);
  assert.equal(res.body.teachers[3].verified, false);
  assert.equal("teacherId" in res.body.teachers[1], false);
});

test("teacher photo uploads map primary and gallery files without exposing storage details", async (t) => {
  const state = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = state; });
  const body = { type: "teacher", name: "Gallery teacher", qualification: "M.Ed", subjects: "English", experience: "5" };
  t.mock.method(FeaturedProfile, "create", async (data) => {
    assert.equal(data.imageUrl, "/uploads/featured/primary.webp");
    assert.deepEqual(data.galleryImages, ["/uploads/featured/one.webp", "/uploads/featured/two.webp"]);
    return data;
  });
  const res = response();
  await createFeaturedProfile({
    body,
    files: {
      image: [{ filename: "primary.webp" }],
      galleryImages: [{ filename: "one.webp" }, { filename: "two.webp" }],
    },
  }, res, next);
  assert.equal(res.code, 201);
  assert.deepEqual(res.body.profile.galleryImages, ["/uploads/featured/one.webp", "/uploads/featured/two.webp"]);
});

test("original admin create and edit payloads still work without linking a registration", async (t) => {
  const state = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = state; });
  const body = { type: "teacher", name: "Original profile", qualification: "B.Ed", subjects: "Maths, English", experience: "3", isActive: "true", sortOrder: "2" };
  t.mock.method(FeaturedProfile, "create", async (data) => { assert.equal(data.teacherId, undefined); assert.equal(data.name, body.name); return data; });
  const created = response();
  await createFeaturedProfile({ body }, created, next);
  assert.equal(created.code, 201);
  const existing = { ...body, teacherId: "507f1f77bcf86cd799439011", consentConfirmed: true, description: "Existing introduction", imageUrl: "/uploads/featured/kept.jpg", async save() {} };
  t.mock.method(FeaturedProfile, "findById", async () => existing);
  const updated = response();
  await updateFeaturedProfile({ body: { ...body, name: "Updated name" }, params: { id: "507f1f77bcf86cd799439012" } }, updated, next);
  assert.equal(updated.code, 200);
  assert.equal(existing.imageUrl, "/uploads/featured/kept.jpg");
  assert.equal(existing.teacherId, "507f1f77bcf86cd799439011");
  assert.equal(existing.consentConfirmed, true);
  assert.equal(existing.description, "Existing introduction");
  assert.equal(existing.name, "Updated name");
});
