import { calculateAssignmentFinance } from "../services/assignment-finance.service.js";

export const previewAssignmentFinance = (req, res, next) => {
  try {
    const finance = calculateAssignmentFinance(req.body || {});
    return res.json({ success: true, finance, suggestedCommission: finance.platformMargin });
  } catch (error) { return next(error); }
};
