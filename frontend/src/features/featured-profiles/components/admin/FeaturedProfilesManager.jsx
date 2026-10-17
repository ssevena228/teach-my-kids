import { useEffect, useState } from "react";
import useInlineEditorFocus from "../../../../components/admin/useInlineEditorFocus.js";
import ClientDataTable from "../../../../components/admin/ClientDataTable.jsx";
import RecordTags from "../../../../components/admin/RecordTags.jsx";
import AdminActionButton from "../../../../components/admin/AdminActionButton.jsx";
import Select from "../../../../components/ui/Select.jsx";
import { getApiError } from "../../../../services/api.js";
import { imageUrl } from "../../../../utils/media.js";
import { createFeaturedProfile, deleteFeaturedProfile, getAdminFeaturedProfiles, updateFeaturedProfile } from "../../api.js";
import { listTutorOptions } from "../../../tutors/api.js";
import SubjectMultiSelect from "../../../subjects/components/SubjectMultiSelect.jsx";
import { useSubjects } from "../../../subjects/hooks/useSubjects.js";
import { useClasses } from "../../../classes/hooks/useClasses.js";

const emptyForm = { type: "teacher", teacherId: "", consentConfirmed: false, description: "", locations: "", name: "", qualification: "", subjects: [], experience: "", school: "", classGrade: "", achievement: "", isActive: false, sortOrder: 0, image: null, galleryFiles: [], existingGalleryImages: [], removeGalleryImages: false };
const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const statusClasses = { teacher: "admin-status-success", student: "admin-status-success", specialist: "admin-status-success" };

const FeaturedProfilesManager = ({ specialistOnly = false, compact = false }) => {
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

  const { sectionRef, editorRef, rememberTrigger } = useInlineEditorFocus(open, editingId || form.type, !loading && !saving);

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
    if (!specialistOnly) listTutorOptions().then(({ data }) => { if (mounted) setTutors(data.tutors); }).catch(() => {});
    getAdminFeaturedProfiles().then(({ data }) => {
      if (mounted) setProfiles(data.profiles || []);
    }).catch((error) => {
      if (mounted) setMessage({ type: "error", text: getApiError(error, "Unable to load featured profiles.") });
    }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [specialistOnly]);

  const update = (name, value) => setForm((current) => ({ ...current, [name]: value, ...(name === "consentConfirmed" && !value ? { isActive: false } : {}) }));
  const startCreate = (type) => { setEditingId(null); setForm({ ...emptyForm, type }); setMessage({ type: "", text: "" }); setOpen(true); };
  const startEdit = (profile) => {
    const { galleryImages = [], ...profileData } = profile;
    setEditingId(profile._id);
    setForm({ ...emptyForm, ...profileData, locations: (profile.locations || []).join(", "), teacherId: profile.type === "specialist" ? "" : profile.teacherId || "", consentConfirmed: Boolean(profile.consentConfirmed), subjects: profile.subjects || [], image: null, galleryFiles: [], existingGalleryImages: galleryImages, removeGalleryImages: false });
    setMessage({ type: "", text: "" }); setOpen(true);
  };
  const closeForm = () => { setOpen(false); setEditingId(null); setForm(emptyForm); };

  const save = async (event) => {
    event.preventDefault();
    if (form.isActive && !form.consentConfirmed) {
      setMessage({ type: "error", text: "Confirm permission to publish this profile and photo before saving it as active." });
      event.currentTarget.querySelector('[name="consentConfirmed"]')?.focus();
      return;
    }
    setSaving(true); setMessage({ type: "", text: "" });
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

  const columns = [
    { accessorKey: "name", header: "Profile", cell: ({ row }) => <div className="flex min-w-44 max-w-64 items-center gap-3"><div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">{row.original.imageUrl ? <img src={imageUrl(row.original.imageUrl)} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-[10px] text-slate-400">No image</span>}</div><strong className="break-words font-semibold text-slate-900 [overflow-wrap:anywhere]">{row.original.name}</strong></div> },
    { id: "details", header: "Details", enableSorting: false, cell: ({ row }) => <div className="min-w-48 max-w-72 space-y-2 break-words text-xs text-slate-600 [overflow-wrap:anywhere]">{row.original.type === "student" ? <><p className="font-medium text-slate-700">{row.original.school}</p><p>{/^\d{1,2}$/.test(String(row.original.classGrade)) ? `Class ${row.original.classGrade}` : row.original.classGrade}</p><p>{row.original.achievement}</p></> : <><p className="font-medium text-slate-700">{row.original.qualification}</p><p>{row.original.experience} years experience</p><RecordTags items={row.original.subjects || []} label="subjects" /></>}</div> },
    { accessorKey: "sortOrder", header: "Display order", cell: ({ getValue }) => <span className="text-xs text-slate-600">{getValue() ?? 0}</span> },
    { id: "status", header: "Status", enableSorting: false, cell: ({ row }) => <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${row.original.isActive && row.original.consentConfirmed ? statusClasses[row.original.type] : "bg-slate-100 text-slate-500"}`}>{row.original.isActive ? row.original.consentConfirmed ? "Active" : "Needs permission" : "Hidden"}</span> },
    { id: "actions", header: "Actions", enableSorting: false, cell: ({ row }) => <div className="flex gap-2"><AdminActionButton compact action="edit" disabled={saving} label={`Edit ${row.original.name}`} data-focus-return={`profile-${row.original._id}`} onClick={(event) => { rememberTrigger(event); startEdit(row.original); }} /><AdminActionButton compact action="delete" disabled={saving} label={`Delete ${row.original.name}`} onClick={() => remove(row.original)} /></div> },
  ];

  return <section ref={sectionRef} tabIndex={-1} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6">
    <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
      <div className="min-w-0"><h2 className="text-lg sm:text-xl font-bold text-slate-900">{specialistOnly ? "Subject specialist teachers" : "Top teachers & topper students"}</h2><p className="mt-2 text-xs sm:text-sm text-slate-600">{specialistOnly ? "Create independent specialist profiles for public subject pages. Enter their details manually and select every relevant subject. These profiles are separate from registered tutors." : "Active top profiles appear on the homepage. Linking a registered tutor adds their verification status and teaching locations."}</p></div>
      {specialistOnly ? <button type="button" data-focus-return="create-specialist" onClick={(event) => { rememberTrigger(event); startCreate("specialist"); }} className="w-full rounded-lg bg-violet-600 px-3 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-violet-700 sm:w-auto">+ Subject specialist</button> : <div className="flex w-full gap-2 sm:w-auto"><button type="button" data-focus-return="create-teacher" onClick={(event) => { rememberTrigger(event); startCreate("teacher"); }} className="flex-1 rounded-lg bg-indigo-600 px-3 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 sm:flex-none">+ Top teacher</button><button type="button" data-focus-return="create-student" onClick={(event) => { rememberTrigger(event); startCreate("student"); }} className="flex-1 rounded-lg bg-emerald-600 px-3 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 sm:flex-none">+ Top student</button></div>}
    </div>
    {message.text && <p role="status" className={`mt-4 rounded-lg px-4 py-3 text-xs sm:text-sm ${message.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{message.text}</p>}
    {open && <form ref={editorRef} onSubmit={save} className="scroll-mt-24 mt-5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 sm:mt-6 sm:p-5">
      <div className="flex items-center justify-between gap-3"><h3 className="font-semibold text-slate-900">{editingId ? "Edit" : "Add"} {form.type === "specialist" ? "subject specialist" : `top ${form.type}`}</h3><button type="button" onClick={closeForm} aria-label="Close" title="Close" className="grid h-9 w-9 place-items-center rounded-lg text-xs sm:text-sm font-semibold text-slate-500 hover:bg-white hover:text-slate-800">✕</button></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {form.type === "teacher" && <label className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">Link a verified registered tutor (optional)<Select className={inputClass} value={form.teacherId} onChange={(e) => update("teacherId", e.target.value)}><option value="">Independent featured profile</option>{form.teacherId && !tutors.some((tutor) => tutor._id === form.teacherId) && <option value={form.teacherId}>Existing linked tutor (check verification / availability)</option>}{tutors.map((tutor) => <option key={tutor._id} value={tutor._id}>{tutor.fullName} · {tutor.subjects.join(", ")}</option>)}</Select></label>}
        <label className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 sm:col-span-2"><input name="consentConfirmed" type="checkbox" checked={form.consentConfirmed} onChange={(e) => update("consentConfirmed", e.target.checked)} />Permission to publish this profile/story and photo has been confirmed (parent/guardian permission for a minor).</label>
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
        <div className="space-y-2 sm:col-span-2">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 sm:text-sm"><input type="checkbox" checked={Boolean(form.isActive)} onChange={(event) => update("isActive", event.target.checked)} className="h-4 w-4 accent-indigo-600" />{form.type === "specialist" ? "Active on subject pages" : "Active on homepage"}</label>
          <p aria-live="polite" className={`text-xs ${form.isActive && !form.consentConfirmed ? "text-amber-700" : "text-slate-500"}`}>{form.isActive && !form.consentConfirmed ? "Confirm the publication permission checkbox above, then save to activate this profile." : form.isActive ? "Save this profile to publish it." : "This profile stays hidden until you activate it and save."}</p>
        </div>
      </div>
      <button type="submit" disabled={saving} className="mt-5 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-white disabled:opacity-60">{saving ? "Saving..." : editingId ? "Update profile" : "Create profile"}</button>
    </form>}
    <div className="mt-6 min-w-0 space-y-7">
      {profileGroups.map(({ label, items }) => <section key={label} className="min-w-0">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label} ({items.length})</h3>
        <ClientDataTable compact={compact} columns={columns} data={items} searchFields={["name", "qualification", "subjects", "school", "classGrade", "achievement"]} searchPlaceholder={`Search ${label.toLowerCase()}…`} loading={loading} emptyMessage={`No ${label.toLowerCase()} added yet.`} />
      </section>)}
    </div>
  </section>;
};

export default FeaturedProfilesManager;
