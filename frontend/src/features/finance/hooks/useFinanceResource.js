import { useEffect, useState } from "react";
import { getApiError } from "../../../services/api.js";
import * as api from "../api.js";

export function useFinanceResource(panel, version) {
  const { type, id, kind } = panel; const key = `${type}:${kind || ""}:${id}:${version}`;
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const request = type === "bill" ? api.getFinanceBill(id, { signal: controller.signal }) : type === "transaction" ? api.getFinanceTransaction(kind, id, { signal: controller.signal }) : api.getFinanceLedger(type, id, { signal: controller.signal });
    request.then(({ data }) => { if (!controller.signal.aborted) setResult({ key, data }); }).catch((err) => { if (!controller.signal.aborted) setResult({ key, error: getApiError(err, "Unable to load financial records.") }); });
    return () => controller.abort();
  }, [type, kind, id, version, key]);
  return result?.key === key ? result : { loading: true };
}
