import { useState } from "react";
import Select from "../../../../components/ui/Select.jsx";
import { getApiError } from "../../../../services/api.js";
import { createStudent, updateStudent } from "../../api.js";
import { leadSources } from "../../../../constants/registration.js";
import { studentStatuses } from "../../constants.js";
import SubjectMultiSelect from "../../../subjects/components/SubjectMultiSelect.jsx";
import { useSubjects } from "../../../subjects/hooks/useSubjects.js";
import { useClasses } from "../../../classes/hooks/useClasses.js";
import Field from "../../../../components/admin/form/AdminFormField.jsx";
import Section from "../../../../components/admin/form/AdminFormSection.jsx";

const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const initialForm = {
  fullName: "", guardianName: "", contactNumber: "", email: "", schoolName: "",
  educationBoard: "", classGrade: "", subjectSelection: "all", subjects: [],
  tuitionMode: "Home Tuition", preferredBatchTime: "", addressLine: "",
  locality: "Gomti Nagar", city: "Lucknow", state: "Uttar Pradesh", pincode: "226010",
  status: "new", leadSource: "phone", nextFollowUpAt: "", internalNotes: "",
};

const getInitialForm = (student) => student ? {
  ...initialForm,
  ...Object.fromEntries(Object.keys(initialForm).filter((key) => student[key] !== undefined && key !== "nextFollowUpAt").map((key) => [key, student[key]])),
  subjects: student.subjects || [],
  nextFollowUpAt: student.nextFollowUpAt ? new Date(student.nextFollowUpAt).toISOString().slice(0, 16) : "",
} : initialForm;


const AdminStudentForm = ({ onSuccess, onCancel, student = null }) => {
  const { subjects, loading: subjectsLoading, error: subjectsError } = useSubjects();
  const { classes, loading: classesLoading, error: classesError } = useClasses();
  const [form, setForm] = useState(() => getInitialForm(student));
  const activeClassNames = classes.map((item) => item.name);
  const classOptions = [...activeClassNames, ...(form.classGrade && !activeClassNames.includes(form.classGrade) ? [form.classGrade] : [])];
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (form.subjectSelection === "specific" && form.subjects.length === 0) { setError("Please add at least one subject."); return; }
    setSubmitting(true); setError("");
    try {
      const { data } = student
        ? await updateStudent(student._id, form)
        : await createStudent(form);
      onSuccess(data.message);
    } catch (requestError) { setError(getApiError(requestError, "Unable to add student enquiry.")); }
    finally { setSubmitting(false); }
  };

  return <form onSubmit={submit} className="space-y-5">
    <Section title="Student and guardian" subtitle="Contact information entered here is visible only to authorised admins.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Student full name" required><input className={inputClass} value={form.fullName} onChange={(event) => set("fullName", event.target.value)} autoComplete="off" required /></Field>
        <Field label="Parent / guardian name" required><input className={inputClass} value={form.guardianName} onChange={(event) => set("guardianName", event.target.value)} required /></Field>
        <Field label="Mobile number" required><input className={inputClass} type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" value={form.contactNumber} onChange={(event) => set("contactNumber", event.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit mobile number" required /></Field>
        <Field label="Email address" required><input className={inputClass} type="email" value={form.email} onChange={(event) => set("email", event.target.value)} required /></Field>
      </div>
    </Section>

    <Section title="Academic requirement">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="School name" required><input className={inputClass} value={form.schoolName} onChange={(event) => set("schoolName", event.target.value)} required /></Field>
        <Field label="Education board" required><Select className={inputClass} value={form.educationBoard} onChange={(event) => set("educationBoard", event.target.value)} required><option value="">Select board</option>{["CBSE", "ICSE", "State Board", "Other"].map((item) => <option key={item}>{item}</option>)}</Select></Field>
        <Field label="Class / grade" required><Select className={inputClass} value={form.classGrade} onChange={(event) => set("classGrade", event.target.value)} disabled={classesLoading} required><option value="">{classesLoading ? "Loading classes..." : "Select class"}</option>{classOptions.map((item) => <option key={item}>{item}</option>)}</Select>{classesError && <span role="alert" className="mt-1 block text-xs font-normal text-red-600">{classesError}</span>}</Field>
        <Field label="Tuition mode" required><Select className={inputClass} value={form.tuitionMode} onChange={(event) => set("tuitionMode", event.target.value)} required><option>Home Tuition</option><option>Tutor's Center</option><option>Online</option></Select></Field>
        <Field label="Subject requirement" required><Select className={inputClass} value={form.subjectSelection} onChange={(event) => set("subjectSelection", event.target.value)}><option value="all">All Subjects</option><option value="specific">Specific Subjects</option></Select></Field>
        <Field label="Preferred batch time" required><input className={inputClass} type="time" value={form.preferredBatchTime} onChange={(event) => set("preferredBatchTime", event.target.value)} required /></Field>
        {form.subjectSelection === "specific" && <div className="sm:col-span-2"><Field label="Subjects" required><div className="mt-1.5"><SubjectMultiSelect options={subjects} value={form.subjects} onChange={(value) => set("subjects", value)} loading={subjectsLoading} error={subjectsError} /></div></Field></div>}
      </div>
    </Section>

    <Section title="Tuition address">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="House / flat / street" required className="sm:col-span-2"><input className={inputClass} value={form.addressLine} onChange={(event) => set("addressLine", event.target.value)} required /></Field>
        <Field label="Locality / area" required><input className={inputClass} value={form.locality} onChange={(event) => set("locality", event.target.value)} required /></Field>
        <Field label="City" required><input className={inputClass} value={form.city} onChange={(event) => set("city", event.target.value)} required /></Field>
        <Field label="State" required><input className={inputClass} value={form.state} onChange={(event) => set("state", event.target.value)} required /></Field>
        <Field label="Pincode" required><input className={inputClass} inputMode="numeric" pattern="[0-9]{6}" value={form.pincode} onChange={(event) => set("pincode", event.target.value.replace(/\D/g, "").slice(0, 6))} required /></Field>
      </div>
    </Section>

    <Section title="Admin handling" subtitle="These fields never appear on the public registration form.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Lead source" required><Select className={inputClass} value={form.leadSource} onChange={(event) => set("leadSource", event.target.value)}>{leadSources.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
        <Field label="Enquiry status" required><Select disabled={Boolean(student)} className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500`} value={form.status} onChange={(event) => set("status", event.target.value)}>{studentStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>{student && <span className="mt-1 block text-xs font-normal text-slate-500">Change status from View Profile to preserve workflow history.</span>}</Field>
        <Field label="Next follow-up"><input className={inputClass} type="datetime-local" value={form.nextFollowUpAt} onChange={(event) => set("nextFollowUpAt", event.target.value)} /></Field>
        <Field label="Internal notes" className="sm:col-span-2"><textarea className={inputClass} rows="3" maxLength="2000" value={form.internalNotes} onChange={(event) => set("internalNotes", event.target.value)} placeholder="Requirements, budget, call summary or other private notes" /></Field>
      </div>
    </Section>

    {error && <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    <div className="sticky bottom-0 flex flex-wrap justify-end gap-3 border-t border-slate-200 bg-slate-50/95 py-4 backdrop-blur"><button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white">Cancel</button><button type="submit" disabled={submitting} className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{submitting ? "Saving..." : student ? "Save student changes" : "Add student enquiry"}</button></div>
  </form>;
};

export default AdminStudentForm;
