import TutorSuspensionGuidance from "./TutorSuspensionGuidance.jsx";
import { useState } from "react";
import Select from "../../../../components/ui/Select.jsx";
import { getApiError } from "../../../../services/api.js";
import { createTutor, updateTutor } from "../../api.js";
import { leadSources } from "../../../../constants/registration.js";
import { availabilityStatuses, verificationStatuses } from "../../constants.js";
import TagInput from "../../../../components/admin/TagInput.jsx";
import SubjectMultiSelect from "../../../subjects/components/SubjectMultiSelect.jsx";
import { useSubjects } from "../../../subjects/hooks/useSubjects.js";
import { useClasses } from "../../../classes/hooks/useClasses.js";
import Field from "../../../../components/admin/form/AdminFormField.jsx";
import Section from "../../../../components/admin/form/AdminFormSection.jsx";

const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const teachingModes = ["Offline / At Student's Home"];
const initialForm = {
  fullName: "", mobileNumber: "", email: "", gender: "", highestQualification: "",
  teachingExperience: "", subjects: [], specificTopics: "", classesHandled: [],
  currentAddress: "", addressLocality: "", addressCity: "Lucknow", addressState: "Uttar Pradesh",
  addressPincode: "", preferredLocations: [], teachingModes,
  expectedFee: "", expectedFeeCycle: "monthly", feeNegotiable: false, mobileVerified: false, resume: null,
  verificationStatus: "pending_review", availabilityStatus: "available", leadSource: "phone", internalNotes: "",
};

const getInitialForm = (tutor) => tutor ? {
  ...initialForm,
  ...Object.fromEntries(Object.keys(initialForm).filter((key) => tutor[key] !== undefined && key !== "resume").map((key) => [key, tutor[key]])),
  subjects: tutor.subjects || [], classesHandled: tutor.classesHandled || [],
  preferredLocations: tutor.preferredLocations || [], teachingModes, resume: null,
} : initialForm;

const CheckboxGroup = ({ options, value, onChange }) => <div className="mt-1.5 grid gap-2 sm:grid-cols-2">{options.map((item) => <label key={item} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${value.includes(item) ? "border-indigo-300 bg-indigo-50 text-indigo-800" : "border-slate-200 bg-white text-slate-600"}`}><input type="checkbox" checked={value.includes(item)} onChange={() => onChange(value.includes(item) ? value.filter((current) => current !== item) : [...value, item])} className="accent-indigo-600" />{item}</label>)}</div>;

const AdminTeacherForm = ({ onSuccess, onCancel, tutor = null }) => {
  const { subjects, loading: subjectsLoading, error: subjectsError } = useSubjects();
  const { classes, loading: classesLoading, error: classesError } = useClasses();
  const [form, setForm] = useState(() => getInitialForm(tutor));
  const activeClassNames = classes.map((item) => item.name);
  const classOptions = [...activeClassNames, ...form.classesHandled.filter((item) => !activeClassNames.includes(item))];
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const set = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setError("");
  };

  const chooseResume = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) { set("resume", null); return; }
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx"].includes(extension) || file.size > 500 * 1024) {
      event.target.value = ""; set("resume", null);
      setError(extension && ["pdf", "docx"].includes(extension) ? "Resume must be 500 KB or smaller." : "Resume must be a PDF or DOCX file.");
      return;
    }
    set("resume", file); setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    const missing = [
      !form.subjects.length && "at least one subject",
      !form.classesHandled.length && "at least one class",
      !form.preferredLocations.length && "a preferred location (type it and press Add)",
      !form.teachingModes.length && "at least one teaching mode",
    ].filter(Boolean);
    if (missing.length) {
      setError(`Please add ${missing.join(", ")}.`); return;
    }
    setSubmitting(true); setError("");
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => { if (Array.isArray(value)) value.forEach((item) => body.append(key, item)); else if (value !== null) body.append(key, value); });
    try {
      const { data } = tutor
        ? await updateTutor(tutor._id, body)
        : await createTutor(body);
      onSuccess(data.message);
    } catch (requestError) { setError(getApiError(requestError, "Unable to add tutor profile.")); }
    finally { setSubmitting(false); }
  };

  return <form onSubmit={submit} className="space-y-5">
    <Section title="Tutor profile">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" required><input className={inputClass} value={form.fullName} onChange={(event) => set("fullName", event.target.value)} required /></Field>
        <Field label="Mobile number" required><input className={inputClass} type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" value={form.mobileNumber} onChange={(event) => set("mobileNumber", event.target.value.replace(/\D/g, "").slice(0, 10))} required /></Field>
        <Field label="Email address" required><input className={inputClass} type="email" value={form.email} onChange={(event) => set("email", event.target.value)} required /></Field>
        <Field label="Gender" required><Select className={inputClass} value={form.gender} onChange={(event) => set("gender", event.target.value)} required><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option></Select></Field>
        <Field label="Highest qualification" required><input className={inputClass} value={form.highestQualification} onChange={(event) => set("highestQualification", event.target.value)} placeholder="e.g. M.Sc, B.Ed" required /></Field>
        <Field label="Teaching experience (years)" required><input className={inputClass} type="number" min="0" max="70" step="0.5" value={form.teachingExperience} onChange={(event) => set("teachingExperience", event.target.value)} required /></Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700"><input type="checkbox" checked={form.mobileVerified} onChange={(event) => set("mobileVerified", event.target.checked)} className="accent-indigo-600" />Mobile number manually verified</label>
      </div>
    </Section>

    <Section title="Teaching expertise">
      <div className="space-y-4">
        <Field label="Subjects" required><div className="mt-1.5"><SubjectMultiSelect options={subjects} value={form.subjects} onChange={(value) => set("subjects", value)} loading={subjectsLoading} error={subjectsError} /></div></Field>
        <Field label="Specific topics"><textarea className={inputClass} rows="2" maxLength="500" value={form.specificTopics} onChange={(event) => set("specificTopics", event.target.value)} placeholder="e.g. JEE Calculus, NEET Organic Chemistry" /></Field>
        <Field label="Classes handled" required>{classesError ? <p role="alert" className="mt-1.5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{classesError}</p> : classesLoading ? <p className="mt-1.5 text-sm text-slate-500">Loading classes...</p> : <CheckboxGroup options={classOptions} value={form.classesHandled} onChange={(value) => set("classesHandled", value)} />}</Field>
      </div>
    </Section>

    <Section title="Current residential address">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="House / flat / street" required className="sm:col-span-2"><textarea className={inputClass} rows="2" value={form.currentAddress} onChange={(event) => set("currentAddress", event.target.value)} required /></Field>
        <Field label="Locality / area" required><input className={inputClass} value={form.addressLocality} onChange={(event) => set("addressLocality", event.target.value)} required /></Field>
        <Field label="City" required><input className={inputClass} value={form.addressCity} onChange={(event) => set("addressCity", event.target.value)} required /></Field>
        <Field label="State" required><input className={inputClass} value={form.addressState} onChange={(event) => set("addressState", event.target.value)} required /></Field>
        <Field label="Pincode" required><input className={inputClass} inputMode="numeric" pattern="[0-9]{6}" value={form.addressPincode} onChange={(event) => set("addressPincode", event.target.value.replace(/\D/g, "").slice(0, 6))} required /></Field>
      </div>
    </Section>

    <Section title="Teaching preferences">
      <div className="space-y-4">
        <Field label="Preferred teaching locations" required><div className="mt-1.5"><TagInput value={form.preferredLocations} onChange={(value) => set("preferredLocations", value)} placeholder="Type area and press Enter" /></div></Field>
        <Field label="Teaching mode" required><input type="text" value="Home Tuition at Student's Home" readOnly aria-readonly="true" className={`${inputClass} cursor-not-allowed bg-slate-50 text-slate-600`} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`Expected ${form.expectedFeeCycle} fee (₹)`}><input className={inputClass} type="number" min="0" value={form.expectedFee} onChange={(event) => set("expectedFee", event.target.value)} /></Field>
          <Field label="Expected fee cycle"><Select className={inputClass} value={form.expectedFeeCycle} onChange={(event) => set("expectedFeeCycle", event.target.value)}><option value="monthly">Monthly</option><option value="hourly">Hourly</option></Select></Field>
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.feeNegotiable} onChange={(event) => set("feeNegotiable", event.target.checked)} className="accent-indigo-600" />Fee is negotiable</label>
        </div>
      </div>
    </Section>

    <Section title="Admin verification" subtitle="Resume is optional for admin entry and can be collected later.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Verification status" required><Select className={inputClass} value={form.verificationStatus} onChange={(event) => set("verificationStatus", event.target.value)}>{verificationStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
        <Field label="Availability" required><Select className={inputClass} value={form.availabilityStatus} onChange={(event) => set("availabilityStatus", event.target.value)}>{availabilityStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
        <Field label="Lead source" required><Select className={inputClass} value={form.leadSource} onChange={(event) => set("leadSource", event.target.value)}>{leadSources.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
        <Field label={tutor?.resume?.originalName ? "Replace resume / CV" : "Resume / CV"}><input className={`${inputClass} file:mr-3 file:rounded file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700`} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={chooseResume} />{form.resume ? <span className="mt-1 block text-xs text-emerald-700">✓ New file: {form.resume.name}</span> : tutor?.resume?.originalName && <span className="mt-1 block text-xs font-normal text-slate-500">Current: {tutor.resume.originalName}</span>}</Field>
        <Field label="Internal notes" className="sm:col-span-2"><textarea className={inputClass} rows="3" maxLength="2000" value={form.internalNotes} onChange={(event) => set("internalNotes", event.target.value)} placeholder="Document verification, interview notes or restrictions" /></Field>
      </div>
    </Section>

    {tutor && !["verified", "rejected"].includes(form.verificationStatus) && <TutorSuspensionGuidance tutorId={tutor._id} />}
    {error && <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    <div className="sticky bottom-0 flex flex-wrap justify-end gap-3 border-t border-slate-200 bg-slate-50/95 py-4 backdrop-blur"><button type="button" onClick={onCancel} aria-label="Close" title="Close" className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white">✕</button><button type="submit" disabled={submitting} className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{submitting ? "Saving..." : tutor ? "Save tutor changes" : "Add tutor profile"}</button></div>
  </form>;
};

export default AdminTeacherForm;
