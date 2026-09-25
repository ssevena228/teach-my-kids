import { useState } from "react";

const TagInput = ({ value, onChange, placeholder, suggestions = [] }) => {
  const [draft, setDraft] = useState("");
  const add = (rawValue = draft) => {
    const item = rawValue.trim().replace(/\s+/g, " ");
    if (item && !value.some((current) => current.toLowerCase() === item.toLowerCase())) onChange([...value, item]);
    setDraft("");
  };
  return <div className="rounded-lg border border-slate-300 bg-white p-2 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
    <div className="flex flex-wrap gap-1.5">{value.map((item) => <button type="button" key={item} onClick={() => onChange(value.filter((current) => current !== item))} className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700" title={`Remove ${item}`}>{item} ×</button>)}</div>
    <div className="mt-1 flex gap-2"><input value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={() => add()} onKeyDown={(event) => { if (event.key === "Enter" || event.key === ",") { event.preventDefault(); add(); } }} list={suggestions.length ? `${placeholder.replace(/\W/g, "-")}-list` : undefined} className="min-w-0 flex-1 border-0 px-1 py-1.5 text-sm outline-none" placeholder={placeholder} /><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => add()} disabled={!draft.trim()} className="rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white disabled:opacity-40">Add</button></div>
    {suggestions.length > 0 && <datalist id={`${placeholder.replace(/\W/g, "-")}-list`}>{suggestions.map((item) => <option key={item} value={item} />)}</datalist>}
  </div>;
};

export default TagInput;
