import { useEffect, useState } from "react";
import { api, getApiError } from "../../services/api.js";
import SubjectMultiSelect from "../public/SubjectMultiSelect.jsx";
import { useSubjects } from "../../hooks/useSubjects.js";

const emptyForm = { type: "teacher", teacherId: "", consentConfirmed: false, description: "", locations: "", name: "", qualification: "", subjects: [], experience: "", school: "", classGrade: "", achievement: "", isActive: true, sortOrder: 0, image: null };
const imageBaseUrl = (import.meta.env.VITE_API_URL || "/api").replace(/\/api\/?$/, "");
const imageUrl = (value) => value ? `${imageBaseUrl}${value}` : "";
const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const statusClasses = { teacher: "bg-indigo-50 text-indigo-700", student: "bg-emerald-50 text-emerald-700", specialist: "bg-violet-50 text-violet-700" };

const FeaturedProfilesManager = ({ specialistOnly = false }) => {
  const { subjects: subjectOptions, loading: subjectsLoading, error: subjectsError } = useSubjects();
  const [profiles, setProfiles] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const loadProfiles = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/featured-profiles/admin");
      setProfiles(data.profiles || []);
    } catch (error) {
      setMessage({ type: "error", text: getApiError(error, "Unable to load featured profiles.") });
    } finally { setLoading(false); }
  };

  useEffect(() => {
    let mounted = true;
    api.get("/admin-management/tutors/options").then(({ data }) => { if (mounted) setTutors(data.tutors); }).catch(() => {});
    api.get("/featured-profiles/admin").then(({ data }) => {
      if (mounted) setProfiles(data.profiles || []);
    }).catch((error) => {
      if (mounted) setMessage({ type: "error", text: getApiError(error, "Unable to load featured profiles.") });
    }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const update = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const startCreate = (type) => { setEditingId(null); setForm({ ...emptyForm, type }); setMessage({ type: "", text: "" }); setOpen(true); };
  const startEdit = (profile) => {
    setEditingId(profile._id);
    setForm({ ...emptyForm, ...profile, locations: (profile.locations || []).join(", "), teacherId: profile.teacherId || "", consentConfirmed: Boolean(profile.consentConfirmed), subjects: profile.subjects || [], image: null });
    setMessage({ type: "", text: "" }); setOpen(true);
  };
  const closeForm = () => { setOpen(false); setEditingId(null); setForm(emptyForm); };

  const save = async (event) => {
    event.preventDefault(); setSaving(true); setMessage({ type: "", text: "" });
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => { if (key === "image" && value) body.append(key, value); else if (key !== "image" && Array.isArray(value)) value.forEach((item) => body.append(key, item)); else if (key !== "image") body.append(key, value ?? ""); });
    try {
      const request = editingId ? api.put(`/featured-profiles/${editingId}`, body) : api.post("/featured-profiles", body);
      const { data } = await request;
      setMessage({ type: "success", text: data.message }); closeForm(); await loadProfiles();
    } catch (error) { setMessage({ type: "error", text: getApiError(error, "Unable to save featured profile.") }); }
    finally { setSaving(false); }
  };

  const remove = async (profile) => {
    if (!window.confirm(`Delete ${profile.name}'s featured profile?`)) return;
    try { const { data } = await api.delete(`/featured-profiles/${profile._id}`); setMessage({ type: "success", text: data.message }); await loadProfiles(); }
    catch (error) { setMessage({ type: "error", text: getApiError(error, "Unable to delete featured profile.") }); }
  };

  const teachers = profiles.filter((profile) => profile.type === "teacher");
  const students = profiles.filter((profile) => profile.type === "student");
  const specialists = profiles.filter((profile) => profile.type === "specialist");

  return <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className="text-xl font-bold text-slate-900">{specialistOnly ? "Subject specialist teachers" : "Top teachers & topper students"}</h2><p className="mt-2 text-sm text-slate-600">{specialistOnly ? "Add teacher profiles to relevant public subject pages. Enter every subject where the teacher should appear." : "Active top profiles appear on the homepage. Linking a registered tutor adds their verification status and teaching locations."}</p></div>
      {specialistOnly ? <button type="button" onClick={() => startCreate("specialist")} className="w-full rounded-lg bg-violet-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 sm:w-auto">+ Subject specialist</button> : <div className="flex w-full gap-2 sm:w-auto"><button type="button" onClick={() => startCreate("teacher")} className="flex-1 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 sm:flex-none">+ Top teacher</button><button type="button" onClick={() => startCreate("student")} className="flex-1 rounded-lg bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 sm:flex-none">+ Top student</button></div>}
    </div>
    {message.text && <p role="status" className={`mt-4 rounded-lg px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{message.text}</p>}
    {open && <form onSubmit={save} className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3"><h3 className="font-semibold text-slate-900">{editingId ? "Edit" : "Add"} top {form.type}</h3><button type="button" onClick={closeForm} className="text-sm font-semibold text-slate-500 hover:text-slate-800">Cancel</button></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {form.type !== "student" && <label className="text-sm font-medium text-slate-700 sm:col-span-2">Link a verified registered tutor (optional)<select className={inputClass} value={form.teacherId} onChange={(e) => update("teacherId", e.target.value)}><option value="">Independent featured profile</option>{form.teacherId && !tutors.some((tutor) => tutor._id === form.teacherId) && <option value={form.teacherId}>Existing linked tutor (check verification / availability)</option>}{tutors.map((tutor) => <option key={tutor._id} value={tutor._id}>{tutor.fullName} · {tutor.subjects.join(", ")}</option>)}</select></label>}
        <label className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2"><input type="checkbox" checked={form.consentConfirmed} onChange={(e) => update("consentConfirmed", e.target.checked)} />Permission to publish this profile/story and photo has been confirmed (parent/guardian permission for a minor).</label>
        {form.type !== "student" && <label className="text-sm font-medium text-slate-700 sm:col-span-2">Tutor introduction<textarea className={inputClass} rows={3} maxLength={1500} value={form.description || ""} onChange={(e) => update("description", e.target.value)} /></label>}
        {form.type !== "student" && <label className="text-sm font-medium text-slate-700 sm:col-span-2">Teaching locations (optional, comma-separated)<input className={inputClass} value={form.locations} onChange={(e) => update("locations", e.target.value)} placeholder="Gomti Nagar, Lucknow" /></label>}
        <label className="text-sm font-medium text-slate-700">Name<input className={inputClass} value={form.name} onChange={(event) => update("name", event.target.value)} required /></label>
        {form.type !== "student" ? <><label className="text-sm font-medium text-slate-700">Qualification<input className={inputClass} value={form.qualification} onChange={(event) => update("qualification", event.target.value)} required /></label><label className="text-sm font-medium text-slate-700 sm:col-span-2">Subject specializations<span className="mt-1.5 block"><SubjectMultiSelect options={subjectOptions} value={form.subjects} onChange={(value) => update("subjects", value)} loading={subjectsLoading} error={subjectsError} /></span></label><label className="text-sm font-medium text-slate-700">Experience in years<input className={inputClass} type="number" min="0" max="70" value={form.experience} onChange={(event) => update("experience", event.target.value)} required /></label></> : <><label className="text-sm font-medium text-slate-700">School<input className={inputClass} value={form.school} onChange={(event) => update("school", event.target.value)} required /></label><label className="text-sm font-medium text-slate-700">Class / grade<input className={inputClass} value={form.classGrade} onChange={(event) => update("classGrade", event.target.value)} required /></label><label className="text-sm font-medium text-slate-700 sm:col-span-2">Achievement<textarea className={inputClass} rows="2" value={form.achievement} onChange={(event) => update("achievement", event.target.value)} required /></label></>}
        <label className="text-sm font-medium text-slate-700">Profile image<input className={inputClass} type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(event) => update("image", event.target.files?.[0] || null)} /></label>
        <label className="text-sm font-medium text-slate-700">Display order<input className={inputClass} type="number" min="0" value={form.sortOrder} onChange={(event) => update("sortOrder", event.target.value)} /></label>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2"><input type="checkbox" checked={Boolean(form.isActive)} onChange={(event) => update("isActive", event.target.checked)} className="h-4 w-4 accent-indigo-600" />{form.type === "specialist" ? "Active on subject pages" : "Active on homepage"}</label>
      </div>
      <button type="submit" disabled={saving} className="mt-5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Saving..." : editingId ? "Update profile" : "Create profile"}</button>
    </form>}
    {loading ? <p className="mt-6 text-sm text-slate-500">Loading featured profiles...</p> : <div className={`mt-6 grid gap-6 ${specialistOnly ? "" : "lg:grid-cols-2"}`}>
      {(specialistOnly ? [["Subject specialists", specialists, "specialist"]] : [["Teachers", teachers, "teacher"], ["Students", students, "student"]]).map(([label, items, type]) => <div key={label}><h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">{label} ({items.length})</h3><div className={`mt-3 grid gap-3 ${specialistOnly ? "md:grid-cols-2" : ""}`}>{items.map((profile) => <article key={profile._id} className="flex gap-3 rounded-xl border border-slate-200 p-3"><div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">{profile.imageUrl ? <img src={imageUrl(profile.imageUrl)} alt={profile.name} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-slate-400">No image</div>}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h4 className="font-semibold text-slate-900">{profile.name}</h4><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${profile.isActive ? statusClasses[type] : "bg-slate-100 text-slate-500"}`}>{profile.isActive ? "Active" : "Hidden"}</span></div><p className="mt-1 truncate text-xs text-slate-500">{profile.type !== "student" ? `${profile.qualification} · ${(profile.subjects || []).join(", ")}` : `${profile.school} · Class ${profile.classGrade}`}</p><div className="mt-2 flex gap-3 text-xs font-semibold"><button type="button" onClick={() => startEdit(profile)} className="text-indigo-600 hover:underline">Edit</button><button type="button" onClick={() => remove(profile)} className="text-red-600 hover:underline">Delete</button></div></div></article>)}{!items.length && <p className="rounded-lg bg-slate-50 px-3 py-5 text-center text-sm text-slate-500">No {label.toLowerCase()} added yet.</p>}</div></div>)}
    </div>}
  </section>;
};

export default FeaturedProfilesManager;
