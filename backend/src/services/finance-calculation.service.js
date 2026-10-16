export const fail = (message, status = 400) => { const error = new Error(message); error.status = status; throw error; };
export const todayInIndia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
export const dateOnly = (value) => value instanceof Date ? value.toISOString().slice(0, 10) : String(value || "").slice(0, 10);
export const validDate = (value, name = "Date") => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "2000-01-01" || value > "2199-12-31" || Number.isNaN(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) fail(`${name} must be a valid date.`);
  return value;
};
export const validMonth = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) fail("Please select a valid billing month.");
  validDate(`${value}-01`, "Billing month"); return value;
};
export const paise = (value, label = "Amount", { zero = true } = {}) => {
  if (!["string", "number"].includes(typeof value)) fail(`${label} must be a valid amount.`);
  const text = String(value).trim();
  if (text.length > 16 || !/^\d+(\.\d{1,2})?$/.test(text)) fail(`${label} must have no more than two decimal places.`);
  const [whole, part = ""] = text.split("."); const result = BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"));
  if (result > 999999999999n || (!zero && result === 0n)) fail(`${label} is outside the allowed range.`);
  return result;
};
export const rupees = (value) => Number(value) / 100;
const roundRatio = (numerator, denominator) => (numerator + denominator / 2n) / denominator;
export const taxBreakdown = (fee, rate, mode) => {
  const amount = paise(fee, "Fee"), basisPoints = paise(rate, "GST rate");
  if (basisPoints > 10000n || !["inclusive", "exclusive"].includes(mode)) fail("Invalid GST settings.");
  const base = mode === "inclusive" ? roundRatio(amount * 10000n, 10000n + basisPoints) : amount;
  const tax = mode === "inclusive" ? amount - base : roundRatio(base * basisPoints, 10000n);
  if (base + tax > 999999999999n) fail("Bill total exceeds the allowed limit.");
  return { baseFee: rupees(base), gstAmount: rupees(tax), totalAmount: rupees(base + tax) };
};
const days = (start, end) => Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
const dayBefore = (date) => new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10);
const monthDate = (year, month, day) => new Date(Date.UTC(year, month, Math.min(day, new Date(Date.UTC(year, month + 1, 0)).getUTCDate()))).toISOString().slice(0, 10);
export const billingPreview = (assignment, settings, input) => {
  const month = validMonth(input.month); const [year, calendarMonth] = month.split("-").map(Number);
  const index = calendarMonth - 1, tuitionStart = dateOnly(assignment.tuition_started_at);
  if (!tuitionStart || assignment.agreed_fee == null || assignment.tutor_fee == null) fail("Start tuition and save parent/tutor fees before creating a bill.");
  const anchor = Number(tuitionStart.slice(-2));
  const cycleStart = settings.cycle === "anniversary" ? monthDate(year, index, anchor) : `${month}-01`;
  const cycleEnd = dayBefore(monthDate(year, index + 1, settings.cycle === "anniversary" ? anchor : 1));
  const effective = assignment.previous_assignment_id ? dateOnly(assignment.effective_from) : tuitionStart;
  const start = [cycleStart, tuitionStart, effective].sort().at(-1);
  if ((assignment.active === 0 || assignment.active === false) && !assignment.ended_at && !input.lastTeachingDate) fail("Enter the last teaching date for this ended assignment before billing.");
  let end = assignment.ended_at ? [cycleEnd, dayBefore(dateOnly(assignment.ended_at))].sort()[0] : cycleEnd;
  if (input.lastTeachingDate) end = [end, validDate(input.lastTeachingDate, "Last teaching date")].sort()[0];
  if (end < start) fail("This teacher did not teach during the selected billing period.");
  const periodDays = days(start, end), cycleDays = days(cycleStart, cycleEnd);
  const hourly = assignment.fee_cycle === "hourly";
  const pricingRule = input.pricingRule || (hourly ? "hours" : settings.partial_rule === "manual" && periodDays < cycleDays ? "manual" : "prorata");
  if (!["prorata", "full", "manual", "hours"].includes(pricingRule) || (hourly && pricingRule !== "hours") || (!hourly && pricingRule === "hours")) fail("Select a valid pricing rule for this assignment.");
  let fee, payout, quantity = null;
  if (pricingRule === "manual") {
    fee = paise(input.feeOverride, "Agreed period fee", { zero: false }); payout = paise(input.payoutOverride, "Agreed tutor payout");
  } else if (hourly) {
    const units = paise(input.quantity, "Approved teaching hours", { zero: false });
    if (units > 100000n) fail("Approved hours cannot exceed 1,000 per bill.");
    fee = roundRatio(paise(assignment.agreed_fee) * units, 100n); payout = roundRatio(paise(assignment.tutor_fee) * units, 100n); quantity = rupees(units);
  } else {
    const numerator = pricingRule === "full" ? 1n : BigInt(periodDays), denominator = pricingRule === "full" ? 1n : BigInt(cycleDays);
    fee = roundRatio(paise(assignment.agreed_fee) * numerator, denominator); payout = roundRatio(paise(assignment.tutor_fee) * numerator, denominator);
  }
  // Validate products and proration results before writing DECIMAL columns.
  const agreedFee = rupees(fee), tutorPayable = rupees(payout);
  paise(agreedFee, "Period fee", { zero: false }); paise(tutorPayable, "Tutor payout");
  const gstRate = Number(assignment.gst_rate ?? 0), gstMode = assignment.gst_mode || "exclusive";
  const tax = taxBreakdown(agreedFee, gstRate, gstMode);
  let dueDate = monthDate(year, index, settings.due_day || 25);
  if (dueDate < start) dueDate = monthDate(year, index + 1, settings.due_day || 25);
  if (input.dueDate) dueDate = validDate(input.dueDate, "Due date");
  if (dueDate < start) fail("Due date cannot be before the billing period starts.");
  return { assignmentId: assignment.id, studentId: assignment.student_enquiry_id, teacherId: assignment.tutor_id,
    studentName: assignment.student_name, studentCode: assignment.student_code || null, teacherName: assignment.teacher_name, teacherCode: assignment.teacher_code || null,
    periodStart: start, periodEnd: end, dueDate, pricingRule, quantity, agreedFee, gstRate, gstMode, ...tax, tutorPayable,
    platformMargin: rupees(paise(tax.baseFee) - payout), periodDays, cycleDays, cycle: settings.cycle, feeCycle: assignment.fee_cycle,
  };
};
