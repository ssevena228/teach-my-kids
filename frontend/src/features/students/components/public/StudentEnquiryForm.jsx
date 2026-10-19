import { useSiteSettings } from "../../../site-settings/hooks/useSiteSettings.js";
import { useState } from "react";
import Select from "../../../../components/ui/Select.jsx";
import { getApiError } from "../../../../services/api.js";
import { registerStudent } from "../../api.js";
import { useSubjects } from "../../../subjects/hooks/useSubjects.js";
import { useClasses } from "../../../classes/hooks/useClasses.js";
import SubjectMultiSelect from "../../../subjects/components/SubjectMultiSelect.jsx";

const boards = ["CBSE", "ICSE", "State Board", "Other"];
const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100";

const initialForm = (selection) => ({
  fullName: "", guardianName: "", contactNumber: "", email: "", schoolName: "",
  educationBoard: "", classGrade: selection.classGrade || "",
  subjectSelection: selection.subject && selection.subject !== "Discuss with team" ? "specific" : "all",
  subjects: selection.subject && selection.subject !== "Discuss with team" ? [selection.subject] : [],
  tuitionMode: "Home Tuition", addressLine: "", locality: selection.location || "",
  city: "Lucknow", state: "Uttar Pradesh", pincode: "", preferredBatchTime: "",
  requestedTutorId: selection.tutorId || "", requestedTutorName: selection.tutorName || "", contactConsent: false,
});

const Field = ({ label, children, required }) => <label className="block text-sm font-medium text-slate-700">{label}{required && <span className="text-violet-600"> *</span>}<span className="mt-1.5 block">{children}</span></label>;

export default function StudentEnquiryForm({ selection = {} }) {
  const { brandName: configuredBrandName } = useSiteSettings();
  const brandName = configuredBrandName || "our team";
  const { subjects, loading: subjectsLoading, error: subjectsError } = useSubjects();
  const { classes, loading: classesLoading, error: classesError } = useClasses();
  const [form, setForm] = useState(() => initialForm(selection));
  const activeClassNames = classes.map((item) => item.name);
  const classOptions = activeClassNames;
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    if (!activeClassNames.includes(form.classGrade)) { event.preventDefault(); setStatus({ type: "error", message: "Please select an available class." }); return; }
    event.preventDefault(); setLoading(true); setStatus({ type: "", message: "" });
    try { const { data } = await registerStudent(form); setStatus({ type: "success", message: data.message }); setForm(initialForm(selection)); }
    catch (error) { setStatus({ type: "error", message: getApiError(error, "Unable to submit your request.") }); }
    finally { setLoading(false); }
  };
  return <form onSubmit={submit} className="space-y-5">
    {selection.tutorName && <p className="rounded-xl bg-indigo-50 p-3 text-sm font-medium text-indigo-700">Preferred tutor: {selection.tutorName}</p>}
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Full Name" required><input className={inputClass} value={form.fullName} onChange={(event) => set("fullName", event.target.value)} maxLength="100" autoComplete="name" required /></Field>
      <Field label="Parent / Guardian Name" required><input className={inputClass} value={form.guardianName} onChange={(event) => set("guardianName", event.target.value)} maxLength="100" required /></Field>
      <Field label="Contact Number (WhatsApp supported)" required><input className={inputClass} type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" value={form.contactNumber} onChange={(event) => set("contactNumber", event.target.value.replace(/\D/g, "").slice(0, 10))} autoComplete="tel" required /></Field>
      <Field label="Email Address" required><input className={inputClass} type="email" value={form.email} onChange={(event) => set("email", event.target.value)} autoComplete="email" required /></Field>
      <Field label="School Name" required><input className={inputClass} value={form.schoolName} onChange={(event) => set("schoolName", event.target.value)} maxLength="160" required /></Field>
      <Field label="Education Board" required><Select className={inputClass} value={form.educationBoard} onChange={(event) => set("educationBoard", event.target.value)} required><option value="">Select board</option>{boards.map((item) => <option key={item}>{item}</option>)}</Select></Field>
      <Field label="Class / Grade" required><Select className={inputClass} value={activeClassNames.includes(form.classGrade) ? form.classGrade : ""} onChange={(event) => set("classGrade", event.target.value)} disabled={classesLoading} required><option value="">{classesLoading ? "Loading classes..." : "Select class"}</option>{classOptions.map((item) => <option key={item}>{item}</option>)}</Select>{classesError && <span role="alert" className="mt-1 block text-xs text-red-600">{classesError}</span>}</Field>
      <Field label="Preferred Batch Time" required><input className={inputClass} type="time" value={form.preferredBatchTime} onChange={(event) => set("preferredBatchTime", event.target.value)} required /></Field>
    </div>
    <fieldset><legend className="text-sm font-medium text-slate-700">Subject Selection <span className="text-violet-600">*</span></legend><div className="mt-2 flex flex-wrap gap-3">{[["all", "All Subjects"], ["specific", "Specific Subject(s)"]].map(([value, label]) => <label key={value} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-3 text-sm ${form.subjectSelection === value ? "border-violet-400 bg-violet-50 text-violet-800" : "border-slate-200"}`}><input type="radio" name="subjectSelection" value={value} checked={form.subjectSelection === value} onChange={(event) => set("subjectSelection", event.target.value)} className="accent-violet-600" />{label}</label>)}</div></fieldset>
    {form.subjectSelection === "specific" && <Field label="Choose Subjects" required><SubjectMultiSelect options={subjects} value={form.subjects} onChange={(value) => set("subjects", value)} loading={subjectsLoading} error={subjectsError} /></Field>}
    <Field label="Mode of Tuition" required><input type="text" value="Home Tuition" readOnly aria-readonly="true" className={`${inputClass} cursor-not-allowed bg-slate-50 text-slate-600`} /></Field>
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"><h3 className="mb-4 text-sm font-semibold text-slate-900">Tuition Address</h3><div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><Field label="House / Flat / Street" required><input className={inputClass} value={form.addressLine} onChange={(event) => set("addressLine", event.target.value)} placeholder="House no., building and street" autoComplete="address-line1" required /></Field></div><Field label="Locality / Area" required><input className={inputClass} value={form.locality} onChange={(event) => set("locality", event.target.value)} autoComplete="address-level3" required /></Field><Field label="City" required><input className={inputClass} value={form.city} onChange={(event) => set("city", event.target.value)} autoComplete="address-level2" required /></Field><Field label="State" required><input className={inputClass} value={form.state} onChange={(event) => set("state", event.target.value)} autoComplete="address-level1" required /></Field><Field label="Pincode" required><input className={inputClass} inputMode="numeric" pattern="[0-9]{6}" value={form.pincode} onChange={(event) => set("pincode", event.target.value.replace(/\D/g, "").slice(0, 6))} autoComplete="postal-code" required /></Field></div></div>
    <label className="flex items-start gap-3 rounded-xl border border-violet-100 bg-violet-50/60 p-4 text-sm text-slate-700"><input type="checkbox" checked={form.contactConsent} onChange={(event) => set("contactConsent", event.target.checked)} className="mt-0.5 h-4 w-4 accent-violet-600" required /><span>I agree that {brandName} may contact me about this tuition request. Read the <a href="/privacy-policy" className="font-semibold text-violet-700 underline">privacy policy</a>.</span></label>
    {status.message && <div role="status" className={`rounded-xl px-4 py-3 text-sm ${status.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{status.message}</div>}
    <button disabled={loading} className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-violet-700 px-5 py-3.5 font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 disabled:opacity-60">{loading ? "Submitting..." : "Request Call Back"}</button>
  </form>;
}
