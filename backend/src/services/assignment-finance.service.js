// Money is calculated as integer paise; GST rates use basis points.
const invalid = (message) => { const error = new Error(message); error.status = 400; throw error; };
const decimalUnits = (value, label, max = 999999999999n) => {
  const text = String(value ?? "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) invalid(`${label} must be a valid amount with no more than two decimal places.`);
  const [whole, fraction = ""] = text.split(".");
  const units = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (units > max) invalid(`${label} is above the allowed limit.`);
  return units;
};
const roundedDivide = (value, divisor) => (value + divisor / 2n) / divisor;
const amount = (paise) => Number(paise) / 100;

export const calculateAssignmentFinance = (input) => {
  const fee = decimalUnits(input.agreedFee, "Parent fee");
  const payout = decimalUnits(input.tutorFee, "Tutor payout");
  if (fee <= 0n || payout <= 0n) invalid("Parent fee and tutor payout must be greater than zero.");
  const rate = decimalUnits(input.gstRate ?? 18, "GST rate", 10000n);
  const gstMode = input.gstMode ?? "exclusive";
  if (!["exclusive", "inclusive"].includes(gstMode)) invalid("Please select a valid GST calculation mode.");
  const base = gstMode === "inclusive" ? roundedDivide(fee * 10000n, 10000n + rate) : fee;
  const tax = gstMode === "inclusive" ? fee - base : roundedDivide(base * rate, 10000n);
  const total = base + tax;
  if (total > 999999999999n) invalid("Parent total is above the allowed limit.");
  if (payout > base) invalid("Tutor payout cannot exceed the tuition fee before GST.");
  const commission = input.tutorCommission === "" || input.tutorCommission == null ? null : decimalUnits(input.tutorCommission, "Commission");
  return {
    agreedFee: amount(fee), tutorFee: amount(payout), gstRate: amount(rate), gstMode,
    baseFee: amount(base), gstAmount: amount(tax), parentTotal: amount(total), platformMargin: amount(base - payout),
    tutorCommission: commission === null ? null : amount(commission),
  };
};
