import ToastMessage from "../../../components/ui/toast/ToastMessage.jsx";
import { useEffect, useState } from "react";
import Select from "../../../components/ui/Select.jsx";
import { listFinanceRecords } from "../api.js";
import { getApiError } from "../../../services/api.js";
import { inputClass } from "../format.js";

export default function PartyPicker({ value, onChange }) {
  const [search, setSearch] = useState(""); const [items, setItems] = useState([]); const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController(); const timer = setTimeout(() => {
      listFinanceRecords("students", { search, page: 1, limit: 50 }, { signal: controller.signal }).then(({ data }) => { setItems(data.items); setError(""); }).catch((err) => { if (!controller.signal.aborted) setError(getApiError(err, "Unable to load students.")); });
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search]);
  return <div className="space-y-3"><label className="block text-sm font-medium text-slate-700">Find student<input className={inputClass} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Student name or ID" /></label>
    <label className="block text-sm font-medium text-slate-700">Student<Select className={inputClass} value={value || ""} onChange={(event) => onChange(event.target.value)} required><option value="">Select student</option>{value && !items.some((item) => item.id === value) && <option value={value}>Selected student</option>}{items.map((item) => <option key={item.id} value={item.id}>{item.full_name} · {item.public_id || "ID pending"}</option>)}</Select></label>
    {error && <ToastMessage message={error} />}
  </div>;
}
