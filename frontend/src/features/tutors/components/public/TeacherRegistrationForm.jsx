import { useSiteSettings } from "../../../site-settings/hooks/useSiteSettings.js";
import { useState } from "react";
import Select from "../../../../components/ui/Select.jsx";
import { getApiError } from "../../../../services/api.js";
import { registerTutor } from "../../api.js";
import { useSubjects } from "../../../subjects/hooks/useSubjects.js";
import { useClasses } from "../../../classes/hooks/useClasses.js";
import SubjectMultiSelect from "../../../subjects/components/SubjectMultiSelect.jsx";

const teacherModes = ["Offline / At Student's Home"];
const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100";

const teacherInitial = {
  fullName: "", mobileNumber: "", email: "", gender: "", highestQualification: "",
  teachingExperience: "", subjects: [], specificTopics: "", classesHandled: [],
  currentAddress: "", addressLocality: "", addressCity: "Lucknow", addressState: "Uttar Pradesh",
  addressPincode: "", preferredLocations: [],
  teachingModes: teacherModes, expectedFee: "", expectedFeeCycle: "monthly", feeNegotiable: false, resume: null, contactConsent: false,
};

const Field = ({ label, children, required }) => <label className="block text-sm font-medium text-slate-700">{label}{required && <span className="text-violet-600"> *</span>}<span className="mt-1.5 block">{children}</span></label>;

const MultiSelectDropdown = ({ options, value, onChange, placeholder }) => {
  const toggle = (option) => onChange(value.includes(option) ? value.filter((item) => item !== option) : [...value, option]);
  return <div data-validation-control className="relative rounded-xl border border-slate-200 bg-white focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
    <input className="pointer-events-none absolute h-px w-px opacity-0" value={value.join(",")} onChange={() => {}} tabIndex={-1} required aria-label="Classes handled" />
    <details className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-sm text-slate-700 [&::-webkit-details-marker]:hidden">
        <span className={value.length ? "line-clamp-1" : "text-slate-400"}>{value.length ? value.join(", ") : placeholder}</span>
        <span aria-hidden="true" className="shrink-0 text-lg text-violet-600 transition group-open:rotate-180">⌄</span>
      </summary>
      <div className="grid max-h-60 gap-1 overflow-y-auto border-t border-slate-100 p-2">
        {options.map((option) => <label key={option} className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition ${value.includes(option) ? "bg-violet-50 font-medium text-violet-800" : "text-slate-700 hover:bg-slate-50"}`}>
          <span>{option}</span>
          <input type="checkbox" checked={value.includes(option)} onChange={() => toggle(option)} className="h-4 w-4 accent-violet-600" />
        </label>)}
      </div>
    </details>
  </div>;
};

const StatusMessage = ({ status }) => status.message ? <div role="status" className={`rounded-xl px-4 py-3 text-sm ${status.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{status.message}</div> : null;

const TeacherRegistrationForm = ({ initialSubject = "" }) => {
  const { brandName: configuredBrandName } = useSiteSettings();
  const brandName = configuredBrandName || "our team";
  const { subjects, loading: subjectsLoading, error: subjectsError } = useSubjects();
  const { classes, loading: classesLoading, error: classesError } = useClasses();
  const [form, setForm] = useState(() => ({ ...teacherInitial, subjects: initialSubject ? [initialSubject] : [] })); const [location, setLocation] = useState("");
  const activeClassNames = classes.map((item) => item.name);
  const classOptions = activeClassNames;
  const [status, setStatus] = useState({ type: "", message: "" }); const [loading, setLoading] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const addLocation = () => { const value = location.trim(); if (value && !form.preferredLocations.includes(value)) set("preferredLocations", [...form.preferredLocations, value]); setLocation(""); };
  const chooseResume = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) { set("resume", null); return; }
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!(extension === "pdf")) {
      event.target.value = ""; set("resume", null);
      setStatus({ type: "error", message: "Please choose a PDF resume." }); return;
    }
    if (file.size > 500 * 1024) {
      event.target.value = ""; set("resume", null);
      setStatus({ type: "error", message: "Resume must be 500 KB or smaller." }); return;
    }
    set("resume", file); setStatus({ type: "", message: "" });
  };
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setStatus({ type: "", message: "" });
    const body = new FormData(); Object.entries(form).forEach(([key, value]) => { if (Array.isArray(value)) value.forEach((item) => body.append(key, item)); else if (value !== null) body.append(key, value); });
    try { const { data } = await registerTutor(body); setStatus({ type: "success", message: data.message }); setForm(teacherInitial); setFileKey((value) => value + 1); }
    catch (error) { setStatus({ type: "error", message: getApiError(error, "Unable to submit your tutor profile.") }); }
    finally { setLoading(false); }
  };
  return <form onSubmit={submit} className="space-y-5">
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Full Name" required><input className={inputClass} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} autoComplete="name" required /></Field>
      <Field label="Mobile Number" required><input className={inputClass} type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" value={form.mobileNumber} onChange={(e) => set("mobileNumber", e.target.value.replace(/\D/g, "").slice(0, 10))} autoComplete="tel" required /></Field>
      <Field label="Email Address" required><input className={inputClass} type="email" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" required /></Field>
      <Field label="Highest Qualification" required><input className={inputClass} placeholder="e.g. B.Tech, M.Sc, B.Ed" value={form.highestQualification} onChange={(e) => set("highestQualification", e.target.value)} required /></Field>
      <Field label="Teaching Experience (years)" required><input className={inputClass} type="number" min="0" max="70" step="0.5" value={form.teachingExperience} onChange={(e) => set("teachingExperience", e.target.value)} required /></Field>
      <Field label={`Expected ${form.expectedFeeCycle} fee (₹)`}><input className={inputClass} type="number" min="0" value={form.expectedFee} onChange={(e) => set("expectedFee", e.target.value)} placeholder="Optional" /></Field>
    </div>
    <Field label="Expected fee cycle"><Select className={inputClass} value={form.expectedFeeCycle} onChange={(event) => set("expectedFeeCycle", event.target.value)}><option value="monthly">Monthly</option><option value="hourly">Hourly</option></Select></Field>
    <Field label="Gender" required><Select className={inputClass} value={form.gender} onChange={(e) => set("gender", e.target.value)} required><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option></Select></Field>
    <Field label="Subjects You Can Teach" required><SubjectMultiSelect options={subjects} value={form.subjects} onChange={(value) => set("subjects", value)} loading={subjectsLoading} error={subjectsError} /></Field>
    <Field label="Specific Topics (optional)"><textarea className={inputClass} rows="2" maxLength="500" value={form.specificTopics} onChange={(e) => set("specificTopics", e.target.value)} placeholder="e.g. JEE Calculus, NEET Organic Chemistry" /></Field>
    <Field label="Classes Handled" required>{classesError ? <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{classesError}</p> : classesLoading ? <p className="text-sm text-slate-500">Loading classes...</p> : <MultiSelectDropdown options={classOptions} value={form.classesHandled} onChange={(value) => set("classesHandled", value)} placeholder="Select one or more classes" />}</Field>
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"><h3 className="mb-4 text-sm font-semibold text-slate-900">Current Residential Address</h3><div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><Field label="House / Flat / Street" required><textarea className={inputClass} rows="2" value={form.currentAddress} onChange={(e) => set("currentAddress", e.target.value)} placeholder="House no., building and street" autoComplete="street-address" required /></Field></div><Field label="Locality / Area" required><input className={inputClass} value={form.addressLocality} onChange={(e) => set("addressLocality", e.target.value)} autoComplete="address-level3" required /></Field><Field label="City" required><input className={inputClass} value={form.addressCity} onChange={(e) => set("addressCity", e.target.value)} autoComplete="address-level2" required /></Field><Field label="State" required><input className={inputClass} value={form.addressState} onChange={(e) => set("addressState", e.target.value)} autoComplete="address-level1" required /></Field><Field label="Pincode" required><input className={inputClass} inputMode="numeric" pattern="[0-9]{6}" value={form.addressPincode} onChange={(e) => set("addressPincode", e.target.value.replace(/\D/g, "").slice(0, 6))} autoComplete="postal-code" required /></Field></div></div>
    <Field label="Preferred Teaching Locations" required><div className="flex gap-2"><input className={inputClass} ref={(input) => input?.setCustomValidity(form.preferredLocations.length ? "" : "Add at least one preferred teaching location.")} value={location} onChange={(e) => setLocation(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLocation(); } }} placeholder="Type an area and press Add" /><button type="button" onClick={addLocation} className="rounded-xl border border-violet-300 px-4 text-sm font-semibold text-violet-700">Add</button></div><div className="mt-2 flex flex-wrap gap-2">{form.preferredLocations.map((item) => <button type="button" key={item} onClick={() => set("preferredLocations", form.preferredLocations.filter((value) => value !== item))} className="rounded-full bg-violet-100 px-3 py-1 text-xs text-violet-800">{item} ×</button>)}</div></Field>
    <Field label="Teaching Mode Offered" required><input type="text" value="Home Tuition at Student's Home" readOnly aria-readonly="true" className={`${inputClass} cursor-not-allowed bg-slate-50 text-slate-600`} /></Field>
    <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.feeNegotiable} onChange={(e) => set("feeNegotiable", e.target.checked)} className="accent-violet-600" />Fee is negotiable</label>
    <Field label="Upload Resume / CV (PDF, max 500 KB)" required><input key={fileKey} className={`${inputClass} file:mr-4 file:rounded-lg file:border-0 file:bg-violet-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-violet-700`} type="file" accept=".pdf,application/pdf" onChange={chooseResume} required />{form.resume && <span className="mt-2 flex items-center gap-2 text-xs font-medium text-emerald-700"><span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-100">✓</span>{form.resume.name} ({(form.resume.size / 1024).toFixed(0)} KB) ready to upload</span>}</Field>
    <label className="flex items-start gap-3 rounded-xl border border-violet-100 bg-violet-50/60 p-4 text-sm text-slate-700"><input type="checkbox" checked={form.contactConsent} onChange={(event) => set("contactConsent", event.target.checked)} className="mt-0.5 h-4 w-4 accent-violet-600" required /><span>I agree that {brandName} may contact me about tutoring opportunities and review my submitted profile. Read the <a href="/privacy-policy" className="font-semibold text-violet-700 underline">privacy policy</a>.</span></label>
    <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">Your registration will be submitted for admin review.</p>
    <StatusMessage status={status} /><button disabled={loading} className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-violet-700 px-5 py-3.5 font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 disabled:opacity-60">{loading ? "Submitting..." : "Submit Tutor Profile"}</button>
  </form>;
};

export default TeacherRegistrationForm;
