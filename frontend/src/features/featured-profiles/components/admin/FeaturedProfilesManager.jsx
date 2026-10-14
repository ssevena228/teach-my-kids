import { useEffect, useState } from "react";
import AdminActionButton from "../../../../components/admin/AdminActionButton.jsx";
import Select from "../../../../components/ui/Select.jsx";
import { getApiError } from "../../../../services/api.js";
import { imageUrl } from "../../../../utils/media.js";
import { createFeaturedProfile, deleteFeaturedProfile, getAdminFeaturedProfiles, updateFeaturedProfile } from "../../api.js";
import { listTutorOptions } from "../../../tutors/api.js";
import SubjectMultiSelect from "../../../subjects/components/SubjectMultiSelect.jsx";
import { useSubjects } from "../../../subjects/hooks/useSubjects.js";
import { useClasses } from "../../../classes/hooks/useClasses.js";

const emptyForm = { type: "teacher", teacherId: "", consentConfirmed: false, description: "", locations: "", name: "", qualification: "", subjects: [], experience: "", school: "", classGrade: "", achievement: "", isActive: true, sortOrder: 0, image: null, galleryFiles: [], existingGalleryImages: [], removeGalleryImages: false };
const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const statusClasses = { teacher: "admin-status-success", student: "admin-status-success", specialist: "admin-status-success" };

const FeaturedProfilesManager = ({ specialistOnly = false }) => {
  const { subjects: subjectOptions, loading: subjectsLoading, error: subjectsError } = useSubjects();
  const { classes, loading: classesLoading, error: classesError } = useClasses();
  const [profiles, setProfiles] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const activeClassNames = classes.map((item) => item.name);
  const classOptions = [...activeClassNames, ...(form.classGrade && !activeClassNames.includes(form.classGrade) ? [form.classGrade] : [])];
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const loadProfiles = async () => {
    setLoading(true);
    try {
      const { data } = await getAdminFeaturedProfiles();
      setProfiles(data.profiles || []);
    } catch (error) {
      setMessage({ type: "error", text: getApiError(error, "Unable to load featured profiles.") });
    } finally { setLoading(false); }
  };

  useEffect(() => {
    let mounted = true;
    listTutorOptions().then(({ data }) => { if (mounted) setTutors(data.tutors); }).catch(() => {});
    getAdminFeaturedProfiles().then(({ data }) => {
      if (mounted) setProfiles(data.profiles || []);
    }).catch((error) => {
      if (mounted) setMessage({ type: "error", text: getApiError(error, "Unable to load featured profiles.") });
    }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const update = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const startCreate = (type) => { setEditingId(null); setForm({ ...emptyForm, type }); setMessage({ type: "", text: "" }); setOpen(true); };
  const startEdit = (profile) => {
    const { galleryImages = [], ...profileData } = profile;
    setEditingId(profile._id);
    setForm({ ...emptyForm, ...profileData, locations: (profile.locations || []).join(", "), teacherId: profile.teacherId || "", consentConfirmed: Boolean(profile.consentConfirmed), subjects: profile.subjects || [], image: null, galleryFiles: [], existingGalleryImages: galleryImages, removeGalleryImages: false });
    setMessage({ type: "", text: "" }); setOpen(true);
  };
  const closeForm = () => { setOpen(false); setEditingId(null); setForm(emptyForm); };

  const save = async (event) => {
    event.preventDefault(); setSaving(true); setMessage({ type: "", text: "" });
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key === "image" && value) body.append(key, value);
      else if (key === "galleryFiles") value.forEach((file) => body.append("galleryImages", file));
      else if (key === "existingGalleryImages") return;
      else if (key !== "image" && Array.isArray(value)) value.forEach((item) => body.append(key, item));
      else if (key !== "image") body.append(key, value ?? "");
    });
    try {
      const request = editingId ? updateFeaturedProfile(editingId, body) : createFeaturedProfile(body);
      const { data } = await request;
      setMessage({ type: "success", text: data.message }); closeForm(); await loadProfiles();
    } catch (error) { setMessage({ type: "error", text: getApiError(error, "Unable to save featured profile.") }); }
    finally { setSaving(false); }
  };

  const remove = async (profile) => {
    if (!window.confirm(`Delete ${profile.name}'s featured profile?`)) return;
    try { const { data } = await deleteFeaturedProfile(profile._id); setMessage({ type: "success", text: data.message }); await loadProfiles(); }
    catch (error) { setMessage({ type: "error", text: getApiError(error, "Unable to delete featured profile.") }); }
  };

  const teachers = profiles.filter((profile) => profile.type === "teacher");
  const students = profiles.filter((profile) => profile.type === "student");
  const specialists = profiles.filter((profile) => profile.type === "specialist");
  const profileGroups = specialistOnly
    ? [{ label: "Subject specialists", items: specialists }]
    : [{ label: "Teachers", items: teachers }, { label: "Students", items: students }];

  return <section className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6">
    <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
      <div className="min-w-0"><h2 className="text-lg sm:text-xl font-bold text-slate-900">{specialistOnly ? "Subject specialist teachers" : "Top teachers & topper students"}</h2><p className="mt-2 text-xs sm:text-sm text-slate-600">{specialistOnly ? "Add teacher profiles to relevant public subject pages. Enter every subject where the teacher should appear." : "Active top profiles appear on the homepage. Linking a registered tutor adds their verification status and teaching locations."}</p></div>
      {specialistOnly ? <button type="button" onClick={() => startCreate("specialist")} className="w-full rounded-lg bg-violet-600 px-3 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-violet-700 sm:w-auto">+ Subject specialist</button> : <div className="flex w-full gap-2 sm:w-auto"><button type="button" onClick={() => startCreate("teacher")} className="flex-1 rounded-lg bg-indigo-600 px-3 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 sm:flex-none">+ Top teacher</button><button type="button" onClick={() => startCreate("student")} className="flex-1 rounded-lg bg-emerald-600 px-3 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 sm:flex-none">+ Top student</button></div>}
    </div>
    {message.text && <p role="status" className={`mt-4 rounded-lg px-4 py-3 text-xs sm:text-sm ${message.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{message.text}</p>}
    {open && <form onSubmit={save} className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 sm:mt-6 sm:p-5">
      <div className="flex items-center justify-between gap-3"><h3 className="font-semibold text-slate-900">{editingId ? "Edit" : "Add"} top {form.type}</h3><button type="button" onClick={closeForm} aria-label="Close" title="Close" className="grid h-9 w-9 place-items-center rounded-lg text-xs sm:text-sm font-semibold text-slate-500 hover:bg-white hover:text-slate-800">✕</button></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {form.type !== "student" && <label className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">Link a verified registered tutor (optional)<Select className={inputClass} value={form.teacherId} onChange={(e) => update("teacherId", e.target.value)}><option value="">Independent featured profile</option>{form.teacherId && !tutors.some((tutor) => tutor._id === form.teacherId) && <option value={form.teacherId}>Existing linked tutor (check verification / availability)</option>}{tutors.map((tutor) => <option key={tutor._id} value={tutor._id}>{tutor.fullName} · {tutor.subjects.join(", ")}</option>)}</Select></label>}
        <label className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 sm:col-span-2"><input type="checkbox" checked={form.consentConfirmed} onChange={(e) => update("consentConfirmed", e.target.checked)} />Permission to publish this profile/story and photo has been confirmed (parent/guardian permission for a minor).</label>
        {form.type !== "student" && <label className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">Tutor introduction<textarea className={inputClass} rows={3} maxLength={1500} value={form.description || ""} onChange={(e) => update("description", e.target.value)} /></label>}
        {form.type !== "student" && <label className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">Teaching locations (optional, comma-separated)<input className={inputClass} value={form.locations} onChange={(e) => update("locations", e.target.value)} placeholder="Gomti Nagar, Lucknow" /></label>}
        <label className="text-xs sm:text-sm font-medium text-slate-700">Name<input className={inputClass} value={form.name} onChange={(event) => update("name", event.target.value)} required /></label>
        {form.type !== "student" ? <><label className="text-xs sm:text-sm font-medium text-slate-700">Qualification<input className={inputClass} value={form.qualification} onChange={(event) => update("qualification", event.target.value)} required /></label><label className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">Subject specializations<span className="mt-1.5 block"><SubjectMultiSelect options={subjectOptions} value={form.subjects} onChange={(value) => update("subjects", value)} loading={subjectsLoading} error={subjectsError} /></span></label><label className="text-xs sm:text-sm font-medium text-slate-700">Experience in years<input className={inputClass} type="number" min="0" max="70" value={form.experience} onChange={(event) => update("experience", event.target.value)} required /></label></> : <><label className="text-xs sm:text-sm font-medium text-slate-700">School<input className={inputClass} value={form.school} onChange={(event) => update("school", event.target.value)} required /></label><label className="text-xs sm:text-sm font-medium text-slate-700">Class / grade<Select className={inputClass} value={form.classGrade} onChange={(event) => update("classGrade", event.target.value)} disabled={classesLoading} required><option value="">{classesLoading ? "Loading classes..." : "Select class"}</option>{classOptions.map((item) => <option key={item}>{item}</option>)}</Select>{classesError && <span role="alert" className="mt-1 block text-xs font-normal text-red-600">{classesError}</span>}</label><label className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">Achievement<textarea className={inputClass} rows="2" value={form.achievement} onChange={(event) => update("achievement", event.target.value)} required /></label></>}
        <label className="text-xs sm:text-sm font-medium text-slate-700">Primary profile image<input className={inputClass} type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(event) => update("image", event.target.files?.[0] || null)} /></label>
        {form.type !== "student" && <div className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">
          <label>Additional stack photos (maximum 2)<input className={inputClass} type="file" multiple accept=".jpg,.jpeg,.png,.webp" onChange={(event) => update("galleryFiles", [...(event.target.files || [])].slice(0, 2))} /></label>
          <p className="mt-1.5 text-xs font-normal text-slate-500">Uploading new stack photos replaces the existing additional photos. Each image can be up to 1 MB.</p>
          {form.galleryFiles.length > 0 && <p className="mt-2 text-xs font-semibold text-indigo-700">{form.galleryFiles.length} new stack photo{form.galleryFiles.length === 1 ? "" : "s"} selected</p>}
          {!form.galleryFiles.length && form.existingGalleryImages.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{form.existingGalleryImages.map((url) => <img key={url} src={imageUrl(url)} alt="Existing teacher gallery" className="h-16 w-16 rounded-lg object-cover ring-1 ring-slate-200" />)}</div>}
          {form.existingGalleryImages.length > 0 && !form.galleryFiles.length && <label className="mt-3 flex items-center gap-2 font-normal"><input type="checkbox" checked={form.removeGalleryImages} onChange={(event) => update("removeGalleryImages", event.target.checked)} />Remove existing additional photos</label>}
        </div>}
        <label className="text-xs sm:text-sm font-medium text-slate-700">Display order<input className={inputClass} type="number" min="0" value={form.sortOrder} onChange={(event) => update("sortOrder", event.target.value)} /></label>
        <label className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2"><input type="checkbox" checked={Boolean(form.isActive)} onChange={(event) => update("isActive", event.target.checked)} className="h-4 w-4 accent-indigo-600" />{form.type === "specialist" ? "Active on subject pages" : "Active on homepage"}</label>
      </div>
      <button type="submit" disabled={saving} className="mt-5 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-white disabled:opacity-60">{saving ? "Saving..." : editingId ? "Update profile" : "Create profile"}</button>
    </form>}
    {loading ? <p className="mt-6 text-xs sm:text-sm text-slate-500">Loading featured profiles...</p> : <div className="mt-6 space-y-5">
      {profileGroups.map(({ label, items }) => <section key={label}>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 sm:text-sm">{label} ({items.length})</h3>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="max-h-[22rem] overflow-auto">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-slate-50 shadow-[0_1px_0_0_rgb(226,232,240)]"><tr className="text-[11px] font-bold uppercase tracking-wide text-slate-500"><th className="px-3 py-3 sm:px-4">Profile</th><th className="px-3 py-3 sm:px-4">Details</th><th className="px-3 py-3 sm:px-4">Status</th><th className="px-3 py-3 text-right sm:px-4">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {items.map((profile) => <tr key={profile._id} className="align-middle hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 sm:px-4"><div className="flex min-w-0 items-center gap-3"><div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">{profile.imageUrl ? <img src={imageUrl(profile.imageUrl)} alt={profile.name} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[10px] text-slate-400">No image</div>}</div><strong className="max-w-44 truncate text-sm text-slate-900">{profile.name}</strong></div></td>
                  <td className="max-w-sm px-3 py-2.5 text-xs text-slate-500 sm:px-4"><p className="truncate">{profile.type !== "student" ? `${profile.qualification} · ${(profile.subjects || []).join(", ")}` : `${profile.school} · ${/^\d{1,2}$/.test(String(profile.classGrade)) ? `Class ${profile.classGrade}` : profile.classGrade}`}</p></td>
                  <td className="px-3 py-2.5 sm:px-4"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${profile.isActive ? statusClasses[profile.type] : "bg-slate-100 text-slate-500"}`}>{profile.isActive ? "Active" : "Hidden"}</span></td>
                  <td className="px-3 py-2.5 sm:px-4"><div className="flex justify-end gap-1.5"><AdminActionButton compact action="edit" label={`Edit ${profile.type} profile`} onClick={() => startEdit(profile)} /><AdminActionButton compact action="delete" label={`Delete ${profile.type} profile`} onClick={() => remove(profile)} /></div></td>
                </tr>)}
                {!items.length && <tr><td colSpan="4" className="px-4 py-8 text-center text-xs text-slate-500 sm:text-sm">No {label.toLowerCase()} added yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>)}
    </div>}
  </section>;
};

export default FeaturedProfilesManager;
