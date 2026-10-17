export default function SubjectMultiSelect({ options, value, onChange, loading = false, error = "" }) {
  const toggle = (subject) => onChange(value.includes(subject) ? value.filter((item) => item !== subject) : [...value, subject]);
  const availableNames = new Set(options.map((subject) => subject.name));
  const unavailableSelections = value.filter((subject) => !availableNames.has(subject));

  return <div data-validation-control className="relative rounded-xl border border-slate-200 bg-white focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
    <input className="pointer-events-none absolute h-px w-px opacity-0" value={value.join(",")} onChange={() => {}} tabIndex="-1" required aria-label="Selected subjects" />
    <details className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-sm text-slate-600 [&::-webkit-details-marker]:hidden">
        <span>{value.length ? `${value.length} subject${value.length > 1 ? "s" : ""} selected` : loading ? "Loading subjects..." : "Select one or more subjects"}</span>
        <span className="text-violet-600 transition group-open:rotate-180">⌄</span>
      </summary>
      <div className="border-t border-slate-100 p-3">
        {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : !loading && options.length === 0 ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">No subjects are currently available. Please contact our team.</p> : <div className="grid max-h-56 gap-1 overflow-y-auto pr-1 sm:grid-cols-2">
          {options.map((subject) => <label key={subject._id || subject.name} className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-violet-50"><input type="checkbox" checked={value.includes(subject.name)} onChange={() => toggle(subject.name)} className="accent-violet-600" />{subject.name}</label>)}
        </div>}
      </div>
    </details>
    {value.length > 0 && <div className="flex flex-wrap gap-2 border-t border-slate-100 px-3 py-3">{value.map((subject) => <button type="button" key={subject} onClick={() => toggle(subject)} className={`rounded-full px-3 py-1 text-xs font-medium ${availableNames.has(subject) ? "bg-violet-100 text-violet-800" : "bg-amber-100 text-amber-800"}`} title={availableNames.has(subject) ? `Remove ${subject}` : `${subject} is no longer active`}>{subject} ×</button>)}</div>}
    {unavailableSelections.length > 0 && <p className="border-t border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-700">One or more previously selected subjects are no longer active. Remove them before submitting.</p>}
  </div>;
}
