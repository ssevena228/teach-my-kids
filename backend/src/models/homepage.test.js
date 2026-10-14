import test from "node:test";
import assert from "node:assert/strict";
import { Enquiry, Homepage } from "./homepage.model.js";

const valid = { classGrade: "Class 8", subject: "Science", location: "Lucknow", tuitionMode: "Home Tuition", contactNumber: "9876543210", preferredTiming: "5 PM", contactConsent: true };
test("quick enquiry accepts the short form without full student registration details", async () => {
  const enquiry = new Enquiry(valid);
  await enquiry.validate();
  assert.equal(enquiry.status, "new");
});
test("quick enquiry rejects invalid mobile, missing consent and unsupported modes", async () => {
  for (const change of [{ contactNumber: "123" }, { contactConsent: false }, { tuitionMode: "Online" }, { tuitionMode: "Other" }, { classGrade: "" }, { subject: "" }, { location: "   " }]) {
    await assert.rejects(new Enquiry({ ...valid, ...change }).validate(), { name: "ValidationError" });
  }
});
test("testimonials require a real name, review and whole-star rating", async () => {
  const validReview = { name: "Parent", classGrade: "Class 8", review: "Helpful lessons", rating: 5 };
  await new Homepage({ testimonials: [validReview] }).validate();
  for (const change of [{ name: "" }, { review: "" }, { rating: 6 }, { rating: 4.5 }]) {
    await assert.rejects(new Homepage({ testimonials: [{ ...validReview, ...change }] }).validate(), { name: "ValidationError" });
  }
});
