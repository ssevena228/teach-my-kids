import assert from "node:assert/strict";
import test from "node:test";
import { calculateAssignmentFinance } from "./assignment-finance.service.js";
import { previewAssignmentFinance } from "../controllers/assignment-finance.controller.js";
import { safeAssignment } from "../controllers/portal.controller.js";
const input = { agreedFee: 3500, tutorFee: 2500 };

test("GST defaults to 18% on top; commission remains optional", () => {
  const result = calculateAssignmentFinance(input);
  assert.deepEqual(result, { ...input, gstRate: 18, gstMode: "exclusive", baseFee: 3500, gstAmount: 630, parentTotal: 4130, platformMargin: 1000, tutorCommission: null });
});
test("inclusive fee is split into base and GST rounded to paise", () => {
  const result = calculateAssignmentFinance({ ...input, gstMode: "inclusive" });
  assert.equal(result.baseFee, 2966.1); assert.equal(result.gstAmount, 533.9); assert.equal(result.parentTotal, 3500); assert.equal(result.platformMargin, 466.1);
});
test("0% and custom rates retain explicit settings", () => {
  const zero = calculateAssignmentFinance({ ...input, gstRate: 0 });
  assert.equal(zero.parentTotal, 3500); assert.equal(zero.gstAmount, 0);
  const custom = calculateAssignmentFinance({ ...input, gstRate: "12.50" });
  assert.equal(custom.parentTotal, 3937.5); assert.equal(custom.gstRate, 12.5);
});
test("manual commission is preserved independently of margin and parent total", () => {
  const original = calculateAssignmentFinance({ ...input, tutorCommission: "275.25" });
  const edited = calculateAssignmentFinance({ ...input, agreedFee: 4000, tutorCommission: original.tutorCommission });
  assert.equal(edited.tutorCommission, 275.25); assert.equal(edited.platformMargin, 1500); assert.equal(edited.parentTotal, 4720);
  assert.equal(calculateAssignmentFinance({ ...input, tutorCommission: 0 }).tutorCommission, 0);
});
test("tax rounding uses paise and preserves inclusive total exactly", () => {
  const exclusive = calculateAssignmentFinance({ agreedFee: "0.03", tutorFee: "0.01", gstRate: 18 });
  assert.equal(exclusive.gstAmount, 0.01); assert.equal(exclusive.parentTotal, 0.04);
  const inclusive = calculateAssignmentFinance({ agreedFee: "123.45", tutorFee: "100.01", gstMode: "inclusive" });
  assert.equal(Math.round(inclusive.baseFee * 100) + Math.round(inclusive.gstAmount * 100), 12345);
});
test("invalid, over-precision and overflowing amounts/rates are rejected", () => {
  for (const patch of [{ agreedFee: "" }, { agreedFee: -1 }, { agreedFee: "3500.001" }, { tutorFee: "NaN" }, { tutorFee: 0 }, { tutorCommission: -10 }, { tutorCommission: "1.001" }, { gstRate: "" }, { gstRate: -1 }, { gstRate: 101 }, { gstRate: "18.001" }, { gstMode: "wrong" }, { agreedFee: "9999999999.99" }]) {
    assert.throws(() => calculateAssignmentFinance({ ...input, ...patch }), { status: 400 });
  }
});
test("payout cannot exceed base tuition even when inclusive total is higher", () => {
  assert.throws(() => calculateAssignmentFinance({ ...input, tutorFee: 3000, gstMode: "inclusive" }), /before GST/);
});
test("preview ignores forged totals and suggests commission without adding it to parent fee", () => {
  let response;
  previewAssignmentFinance({ body: { ...input, parentTotal: 1, baseFee: 1, platformMargin: 1 } }, { json: (body) => { response = body; } }, (error) => { throw error; });
  assert.equal(response.suggestedCommission, 1000); assert.equal(response.finance.parentTotal, 4130);
});
test("parent sees tax breakdown, while private commission and margin stay hidden", () => {
  const data = { ...calculateAssignmentFinance({ ...input, tutorCommission: 1000 }), commissionCycle: "monthly", commissionNotes: "private", notes: "private" };
  const parent = safeAssignment(data, "student");
  assert.equal(parent.parentTotal, 4130);
  for (const field of ["tutorFee", "tutorCommission", "commissionCycle", "commissionNotes", "platformMargin", "notes"]) assert.ok(!Object.hasOwn(parent, field), field);
  const teacher = safeAssignment(data, "teacher");
  for (const field of ["agreedFee", "baseFee", "gstAmount", "gstRate", "parentTotal", "platformMargin"]) assert.ok(!Object.hasOwn(teacher, field), field);
});
