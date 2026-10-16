import assert from "node:assert/strict";
import test from "node:test";
import { billingPreview, paise, taxBreakdown, validDate } from "./finance-calculation.service.js";
const assignment = { id: "assignment", student_enquiry_id: "student", tutor_id: "teacher", student_name: "Student", teacher_name: "Teacher", tuition_started_at: "2026-10-14", agreed_fee: 3100, tutor_fee: 2480, gst_rate: 18, gst_mode: "exclusive", fee_cycle: "monthly" };
const settings = { cycle: "calendar", due_day: 25, partial_rule: "prorata" };

test("14 October start produces an 18-day first bill with a separate 25 October due date", () => {
  const bill = billingPreview(assignment, settings, { month: "2026-10" });
  assert.equal(bill.periodStart, "2026-10-14"); assert.equal(bill.periodEnd, "2026-10-31"); assert.equal(bill.dueDate, "2026-10-25");
  assert.equal(bill.agreedFee, 1800); assert.equal(bill.tutorPayable, 1440); assert.equal(bill.gstAmount, 324); assert.equal(bill.totalAmount, 2124);
});
test("anniversary billing covers the full month and supports short-month anchors", () => {
  const bill = billingPreview(assignment, { ...settings, cycle: "anniversary" }, { month: "2026-10" });
  assert.equal(bill.periodEnd, "2026-11-13"); assert.equal(bill.agreedFee, 3100);
  const short = billingPreview({ ...assignment, tuition_started_at: "2026-01-31" }, { ...settings, cycle: "anniversary" }, { month: "2026-02" });
  assert.equal(short.periodStart, "2026-02-28"); assert.equal(short.periodEnd, "2026-03-30"); assert.equal(short.dueDate, "2026-03-25");
});
test("teacher change splits calendar periods without charging the change date twice", () => {
  const first = billingPreview({ ...assignment, ended_at: "2026-10-20" }, settings, { month: "2026-10" });
  const next = billingPreview({ ...assignment, previous_assignment_id: "old", effective_from: "2026-10-20" }, settings, { month: "2026-10" });
  assert.equal(first.periodEnd, "2026-10-19"); assert.equal(next.periodStart, "2026-10-20"); assert.equal(first.agreedFee + next.agreedFee, 1800);
});
test("manual first-period agreements and hourly approved hours are explicit", () => {
  assert.throws(() => billingPreview(assignment, { ...settings, partial_rule: "manual" }, { month: "2026-10" }), { status: 400 });
  const manual = billingPreview(assignment, settings, { month: "2026-10", pricingRule: "manual", feeOverride: 1600, payoutOverride: 1200 });
  assert.equal(manual.agreedFee, 1600); assert.equal(manual.tutorPayable, 1200);
  const hourly = billingPreview({ ...assignment, fee_cycle: "hourly", agreed_fee: 500, tutor_fee: 300 }, settings, { month: "2026-10", quantity: "1.50" });
  assert.equal(hourly.agreedFee, 750); assert.equal(hourly.tutorPayable, 450);
});
test("GST extraction and strict amount/date validation", () => {
  assert.deepEqual(taxBreakdown(3500, 18, "inclusive"), { baseFee: 2966.1, gstAmount: 533.9, totalAmount: 3500 });
  assert.equal(paise("0.01"), 1n);
  for (const value of ["1.001", -1, true, [], "", "Infinity"]) assert.throws(() => paise(value), { status: 400 });
  assert.throws(() => validDate("2026-02-30"), { status: 400 });
  assert.throws(() => billingPreview(assignment, settings, { month: "2026-09" }), /did not teach/);
});

test("ended tuition without a recorded end date requires an explicit last teaching date", () => {
  assert.throws(() => billingPreview({ ...assignment, active: 0, status: "completed" }, settings, { month: "2026-10" }), /last teaching date/);
  const bill = billingPreview({ ...assignment, active: 0, status: "completed" }, settings, { month: "2026-10", lastTeachingDate: "2026-10-18" });
  assert.equal(bill.periodEnd, "2026-10-18"); assert.equal(bill.agreedFee, 500);
});
