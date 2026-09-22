import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, getApiError } from "../../services/api.js";
import StudentEnquiryForm from "../../components/public/StudentEnquiryForm.jsx";
import SubjectMultiSelect from "../../components/public/SubjectMultiSelect.jsx";
import { useSubjects } from "../../hooks/useSubjects.js";

const classGroups = ["Primary", "Middle School", "9th–10th", "11th–12th", "Competitive Exams"];
const teacherModes = ["Offline / At Student's Home", "Own Center", "Online"];
const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100";

const defaultSettings = {
  brandName: "Grow Wing", supportHeading: "We're Here to Help",
  supportText: "Reach out through any channel — our team responds fast, every day of the week.",
  phone: "6387488141", whatsapp: "6387488141", email: "info@growingtuition.in",
  location: "Gomti Nagar, Lucknow, Uttar Pradesh",
  responseHours: [{ label: "Mon – Sat", hours: "9 AM – 8 PM" }, { label: "Sunday", hours: "10 AM – 5 PM" }],
  averageResponse: "Average response within 2 hours", socialLinks: {},
};

const teacherInitial = {
  fullName: "", mobileNumber: "", email: "", gender: "", highestQualification: "",
  teachingExperience: "", subjects: [], specificTopics: "", classesHandled: [],
  currentAddress: "", addressLocality: "", addressCity: "Lucknow", addressState: "Uttar Pradesh",
  addressPincode: "", preferredLocations: [], maxTravelDistance: "",
  teachingModes: [], expectedFee: "", feeNegotiable: false, resume: null,
};

const Icon = ({ name, className = "h-5 w-5" }) => {
  const paths = {
    phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1z" />,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    teacher: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M8 9h8M8 12h5"/></>,
    whatsapp: <><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.5-5a8.5 8.5 0 1 1 16.5-4z"/><path d="M9 8.5c.5 3 2 4.5 5 5"/></>,
  };
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
};

const Field = ({ label, children, required }) => <label className="block text-sm font-medium text-slate-700">{label}{required && <span className="text-violet-600"> *</span>}<span className="mt-1.5 block">{children}</span></label>;

const CheckboxGroup = ({ options, value, onChange }) => <div className="grid gap-2 sm:grid-cols-2">{options.map((option) => <label key={option} className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition ${value.includes(option) ? "border-violet-400 bg-violet-50 text-violet-800" : "border-slate-200 bg-white text-slate-600"}`}><input type="checkbox" checked={value.includes(option)} onChange={() => onChange(value.includes(option) ? value.filter((item) => item !== option) : [...value, option])} className="accent-violet-600" />{option}</label>)}</div>;

const StatusMessage = ({ status }) => status.message ? <div role="status" className={`rounded-xl px-4 py-3 text-sm ${status.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{status.message}</div> : null;

const TeacherForm = ({ initialSubject = "" }) => {
  const { subjects, loading: subjectsLoading, error: subjectsError } = useSubjects();
  const [form, setForm] = useState(() => ({ ...teacherInitial, subjects: initialSubject ? [initialSubject] : [] })); const [location, setLocation] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" }); const [loading, setLoading] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const addLocation = () => { const value = location.trim(); if (value && !form.preferredLocations.includes(value)) set("preferredLocations", [...form.preferredLocations, value]); setLocation(""); };
  const chooseResume = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) { set("resume", null); return; }
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx"].includes(extension)) {
      event.target.value = ""; set("resume", null);
      setStatus({ type: "error", message: "Please choose a PDF or DOCX resume." }); return;
    }
    if (file.size > 5 * 1024 * 1024) {
      event.target.value = ""; set("resume", null);
      setStatus({ type: "error", message: "Resume must be 5 MB or smaller." }); return;
    }
    set("resume", file); setStatus({ type: "", message: "" });
  };
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setStatus({ type: "", message: "" });
    const body = new FormData(); Object.entries(form).forEach(([key, value]) => { if (Array.isArray(value)) value.forEach((item) => body.append(key, item)); else if (value !== null) body.append(key, value); });
    try { const { data } = await api.post("/registrations/teachers", body); setStatus({ type: "success", message: data.message }); setForm(teacherInitial); setFileKey((value) => value + 1); }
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
      <Field label="Expected Fee / Hourly Rate (₹)"><input className={inputClass} type="number" min="0" value={form.expectedFee} onChange={(e) => set("expectedFee", e.target.value)} placeholder="Optional" /></Field>
    </div>
    <fieldset><legend className="text-sm font-medium text-slate-700">Gender <span className="text-violet-600">*</span></legend><div className="mt-2 flex flex-wrap gap-3">{["Male", "Female", "Other"].map((item) => <label key={item} className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm"><input type="radio" name="gender" value={item} checked={form.gender === item} onChange={(e) => set("gender", e.target.value)} className="accent-violet-600" required />{item}</label>)}</div></fieldset>
    <Field label="Subjects You Can Teach" required><SubjectMultiSelect options={subjects} value={form.subjects} onChange={(value) => set("subjects", value)} loading={subjectsLoading} error={subjectsError} /></Field>
    <Field label="Specific Topics (optional)"><textarea className={inputClass} rows="2" maxLength="500" value={form.specificTopics} onChange={(e) => set("specificTopics", e.target.value)} placeholder="e.g. JEE Calculus, NEET Organic Chemistry" /></Field>
    <Field label="Classes Handled" required><CheckboxGroup options={classGroups} value={form.classesHandled} onChange={(value) => set("classesHandled", value)} /></Field>
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"><h3 className="mb-4 text-sm font-semibold text-slate-900">Current Residential Address</h3><div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><Field label="House / Flat / Street" required><textarea className={inputClass} rows="2" value={form.currentAddress} onChange={(e) => set("currentAddress", e.target.value)} placeholder="House no., building and street" autoComplete="street-address" required /></Field></div><Field label="Locality / Area" required><input className={inputClass} value={form.addressLocality} onChange={(e) => set("addressLocality", e.target.value)} autoComplete="address-level3" required /></Field><Field label="City" required><input className={inputClass} value={form.addressCity} onChange={(e) => set("addressCity", e.target.value)} autoComplete="address-level2" required /></Field><Field label="State" required><input className={inputClass} value={form.addressState} onChange={(e) => set("addressState", e.target.value)} autoComplete="address-level1" required /></Field><Field label="Pincode" required><input className={inputClass} inputMode="numeric" pattern="[0-9]{6}" value={form.addressPincode} onChange={(e) => set("addressPincode", e.target.value.replace(/\D/g, "").slice(0, 6))} autoComplete="postal-code" required /></Field></div></div>
    <Field label="Preferred Teaching Locations" required><div className="flex gap-2"><input className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLocation(); } }} placeholder="Type an area and press Add" /><button type="button" onClick={addLocation} className="rounded-xl border border-violet-300 px-4 text-sm font-semibold text-violet-700">Add</button></div><div className="mt-2 flex flex-wrap gap-2">{form.preferredLocations.map((item) => <button type="button" key={item} onClick={() => set("preferredLocations", form.preferredLocations.filter((value) => value !== item))} className="rounded-full bg-violet-100 px-3 py-1 text-xs text-violet-800">{item} ×</button>)}</div></Field>
    <Field label="Maximum Travel Distance (km)" required><input className={inputClass} type="number" min="0" max="100" value={form.maxTravelDistance} onChange={(e) => set("maxTravelDistance", e.target.value)} required /></Field>
    <Field label="Teaching Mode Offered" required><CheckboxGroup options={teacherModes} value={form.teachingModes} onChange={(value) => set("teachingModes", value)} /></Field>
    <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.feeNegotiable} onChange={(e) => set("feeNegotiable", e.target.checked)} className="accent-violet-600" />Fee is negotiable</label>
    <Field label="Upload Resume / CV (PDF or DOCX, max 5 MB)" required><input key={fileKey} className={`${inputClass} file:mr-4 file:rounded-lg file:border-0 file:bg-violet-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-violet-700`} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={chooseResume} required />{form.resume && <span className="mt-2 flex items-center gap-2 text-xs font-medium text-emerald-700"><span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-100">✓</span>{form.resume.name} ({(form.resume.size / 1024 / 1024).toFixed(2)} MB) ready to upload</span>}</Field>
    <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">Registration seedhe admin review ke liye submit hogi.</p>
    <StatusMessage status={status} /><button disabled={loading} className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-violet-700 px-5 py-3.5 font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 disabled:opacity-60">{loading ? "Submitting..." : "Submit Tutor Profile"}</button>
  </form>;
};

const ContactPanel = ({ settings }) => {
  const phoneDigits = String(settings.phone || "").replace(/\D/g, "");
  const whatsappDigits = String(settings.whatsapp || "").replace(/\D/g, "");
  const whatsappInternational = whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits;
  const rows = [["phone", "Call Us", settings.phone, phoneDigits ? `tel:${phoneDigits}` : null], ["whatsapp", "WhatsApp", settings.whatsapp, whatsappInternational ? `https://wa.me/${whatsappInternational}` : null], ["mail", "Email", settings.email, `mailto:${settings.email}`], ["pin", "Location", settings.location, null]];
  return <aside className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-violet-200/50 ring-1 ring-violet-100 lg:sticky lg:top-6"><div className="bg-gradient-to-br from-violet-900 to-indigo-950 p-7 text-white"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-white text-sm font-black text-violet-800">GT</div><div><div className="font-semibold">{settings.brandName}</div><div className="text-xs text-violet-200">Lucknow's Tuition Platform</div></div></div><h2 className="mt-6 text-2xl font-bold">{settings.supportHeading}</h2><p className="mt-2 text-sm leading-6 text-violet-200">{settings.supportText}</p></div><div className="p-6"><div className="space-y-1">{rows.map(([icon, label, value, href]) => { const content = <><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600"><Icon name={icon} /></span><span className="min-w-0"><span className="block text-[11px] font-bold uppercase tracking-wider text-violet-400">{label}</span><span className="block break-words text-sm font-semibold text-slate-900 group-hover:text-violet-700">{value}</span></span></>; return href ? <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="group flex items-center gap-4 border-b border-slate-100 py-4 last:border-0">{content}</a> : <div key={label} className="flex items-center gap-4 border-b border-slate-100 py-4 last:border-0">{content}</div>; })}</div><div className="mt-5 rounded-2xl border border-violet-200 bg-violet-50/70 p-4"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-500"><Icon name="clock" className="h-4 w-4" />Response Hours</div><div className="mt-3 space-y-2">{settings.responseHours.map((row, index) => <div key={`${row.label}-${index}`} className="flex justify-between gap-4 text-sm"><strong>{row.label}</strong><span>{row.hours} <i className="inline-block h-2 w-2 rounded-full bg-emerald-400" /></span></div>)}</div><div className="mt-4 border-t border-violet-200 pt-3 text-xs text-violet-500">{settings.averageResponse}</div></div></div></aside>;
};

const Contact = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [role, setRole] = useState(searchParams.get("role") === "teacher" ? "teacher" : "student");
  const [settings, setSettings] = useState(defaultSettings);
  const studentSelection = {
    classGrade: searchParams.get("classGrade") || "",
    subject: searchParams.get("subject") || "",
    location: searchParams.get("location") || "",
    tutorId: searchParams.get("tutorId") || "",
    tutorName: searchParams.get("tutorName") || "",
  };
  const selectRole = (nextRole) => {
    setRole(nextRole);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("role", nextRole);
    setSearchParams(nextParams, { replace: true });
  };
  useEffect(() => { api.get("/site-settings").then(({ data }) => setSettings(data.settings)).catch(() => {}); }, []);
  return (
    <section className="bg-[radial-gradient(circle_at_top_left,#f3e8ff,transparent_32%),linear-gradient(to_bottom,#faf7ff,#f8fafc)] px-4 py-10 sm:px-6 lg:py-16">
      <div className="mx-auto grid max-w-7xl items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(330px,.75fr)]">
        <div className="rounded-[28px] border border-violet-100 bg-white p-5 shadow-[0_30px_80px_-30px_rgba(124,58,237,0.26)] sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-violet-700"><Icon name="user" className="h-5 w-5" /></span>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-violet-500">We reply fast</div>
              <div className="text-sm text-slate-500">Admissions & tutoring support</div>
            </div>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">Get in <span className="text-violet-700">Touch</span></h1>
          <p className="mt-2 text-sm text-slate-500">Fill in your details and we'll call you back shortly.</p>

          <div className="mt-7 border-b border-slate-100 pb-6">
            <div className="mb-3 text-xs font-bold uppercase tracking-[.15em] text-violet-400">Choose registration type</div>
            <div className="grid grid-cols-2 gap-3">{[["student", "Add Student", "user"], ["teacher", "Add Teacher", "teacher"]].map(([value, label, icon]) => <button key={value} type="button" onClick={() => selectRole(value)} className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-4 text-sm font-semibold transition ${role === value ? "border-violet-500 bg-violet-50 text-violet-700 shadow-md shadow-violet-100" : "border-slate-200 text-slate-500 hover:border-violet-200"}`}><Icon name={icon} />{label}</button>)}</div>
          </div>

          <div className="mt-6">
            <div className="mb-5 text-xs font-bold uppercase tracking-[.15em] text-violet-400">{role === "student" ? "Student details" : "Tutor details"}</div>
            {role === "student" ? <StudentEnquiryForm selection={studentSelection} /> : <TeacherForm initialSubject={studentSelection.subject} />}
          </div>

          <p className="mt-4 text-center text-xs text-slate-400">🔒 Your details are private and used only to process your enquiry.</p>
        </div>

        <ContactPanel settings={settings} />
      </div>
    </section>
  );
};

export default Contact;
