import { useEffect, useState } from "react";
import { calculateAssignmentFinance } from "../api.js";
import { getApiError } from "../../../services/api.js";

export const useFinancePreview = ({ agreedFee, tutorFee, gstRate = 18, gstMode = "exclusive" }) => {
  const key = JSON.stringify([agreedFee, tutorFee, gstRate, gstMode]);
  const [result, setResult] = useState(null);
  const ready = agreedFee !== "" && agreedFee != null && tutorFee !== "" && tutorFee != null && gstRate !== "";
  useEffect(() => {
    if (!ready) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      calculateAssignmentFinance({ agreedFee, tutorFee, gstRate, gstMode }, { signal: controller.signal })
        .then(({ data }) => { if (!controller.signal.aborted) setResult({ key, finance: data.finance }); })
        .catch((error) => { if (!controller.signal.aborted) setResult({ key, error: getApiError(error, "Unable to calculate fees. Please try again.") }); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [agreedFee, tutorFee, gstRate, gstMode, key, ready]);
  return ready && result?.key === key ? result : { loading: ready };
};
