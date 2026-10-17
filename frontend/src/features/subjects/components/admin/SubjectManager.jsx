import useInlineEditorFocus from "../../../../components/admin/useInlineEditorFocus.js";
import { useEffect, useMemo, useState } from "react";
import AdminActionButton from "../../../../components/admin/AdminActionButton.jsx";
import { getApiError } from "../../../../services/api.js";
import { createSubject, deleteSubject, listAdminSubjects, updateSubject } from "../../api.js";
import ConfirmationDialog from "../../../../components/admin/ConfirmationDialog.jsx";

const emptyForm = { name: "", icon: "✦", description: "", isActive: true, sortOrder: 0 };
const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export default function SubjectManager() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState({ type: "", text: "" });
  const { sectionRef, editorRef, rememberTrigger } = useInlineEditorFocus(formOpen, editingId, !loading && !saving);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSubjects = async () => {
    setLoading(true);
    try {
      const { data } = await listAdminSubjects();
      setSubjects(data.subjects || []);
    } catch (error) {
      setMessage({ type: "error", text: getApiError(error, "Unable to load subjects.") });
    } finally { setLoading(false); }
  };

  useEffect(() => {
    let active = true;
    listAdminSubjects().then(({ data }) => {
      if (active) setSubjects(data.subjects || []);
    }).catch((error) => {
      if (active) setMessage({ type: "error", text: getApiError(error, "Unable to load subjects.") });
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const counts = useMemo(() => ({ active: subjects.filter((subject) => subject.isActive).length, hidden: subjects.filter((subject) => !subject.isActive).length }), [subjects]);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const closeForm = () => { setFormOpen(false); setEditingId(null); setForm(emptyForm); };
  const startCreate = () => { setEditingId(null); setForm({ ...emptyForm, sortOrder: subjects.length ? Math.max(...subjects.map((subject) => subject.sortOrder || 0)) + 10 : 10 }); setMessage({ type: "", text: "" }); setFormOpen(true); };
  const startEdit = (subject) => { setEditingId(subject._id); setForm({ name: subject.name, icon: subject.icon || "✦", description: subject.description || "", isActive: subject.isActive, sortOrder: subject.sortOrder || 0 }); setMessage({ type: "", text: "" }); setFormOpen(true); };

  const save = async (event) => {
    event.preventDefault(); setSaving(true); setMessage({ type: "", text: "" });
    try {
      const { data } = editingId ? await updateSubject(editingId, form) : await createSubject(form);
      closeForm();
      setMessage({ type: "success", text: data.message });
      await loadSubjects();
    } catch (error) {
      setMessage({ type: "error", text: getApiError(error, "Unable to save subject.") });
    } finally { setSaving(false); }
  };

  const toggleVisibility = async (subject) => {
    setMessage({ type: "", text: "" });
    try {
      const { data } = await updateSubject(subject._id, { ...subject, isActive: !subject.isActive });
      setMessage({ type: "success", text: data.message });
      await loadSubjects();
    } catch (error) { setMessage({ type: "error", text: getApiError(error, "Unable to change subject visibility.") }); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await deleteSubject(deleteTarget._id);
      setDeleteTarget(null);
      setMessage({ type: "success", text: data.message });
      await loadSubjects();
    } catch (error) { setMessage({ type: "error", text: getApiError(error, "Unable to delete subject.") }); }
    finally { setDeleting(false); }
  };

  return <section ref={sectionRef} tabIndex={-1} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className="text-xl font-bold text-slate-900">Website subjects</h2><p className="mt-2 max-w-2xl text-sm text-slate-600">This is the master list used by student and teacher forms, the homepage and public subject pages. Hidden subjects remain in old records but cannot be selected in new forms.</p></div>
      <button type="button" data-focus-return="create" onClick={(event) => { rememberTrigger(event); startCreate(); }} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 sm:w-auto">+ Add subject</button>
    </div>

    <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
      {[["Total", subjects.length, "text-slate-900"], ["Active", counts.active, "text-emerald-700"], ["Hidden", counts.hidden, "text-amber-700"]].map(([label, value, tone]) => <div key={label} className="rounded-xl bg-slate-50 px-2.5 py-3 sm:px-4"><span className="block text-xs font-semibold text-slate-500">{label}</span><strong className={`mt-1 block text-xl ${tone}`}>{value}</strong></div>)}
    </div>

    {message.text && <p role="status" className={`mt-4 rounded-lg px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{message.text}</p>}

    {formOpen && <form ref={editorRef} onSubmit={save} className="scroll-mt-24 mt-6 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{editingId ? "Edit subject" : "Add a new subject"}</h3><p className="mt-1 text-xs text-slate-500">The public URL is generated automatically from the subject name.</p></div><button type="button" onClick={closeForm} disabled={saving} aria-label="Close" title="Close" className="grid h-9 w-9 place-items-center rounded-lg text-sm font-semibold text-slate-500 hover:bg-white hover:text-slate-800">✕</button></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_120px_140px]">
        <label className="text-sm font-medium text-slate-700">Subject name <span className="text-red-500">*</span><input className={inputClass} value={form.name} onChange={(event) => update("name", event.target.value)} maxLength="60" placeholder="e.g. Mathematics" required /></label>
        <label className="text-sm font-medium text-slate-700">Short icon<input className={inputClass} value={form.icon} onChange={(event) => update("icon", event.target.value)} maxLength="12" placeholder="∑" /></label>
        <label className="text-sm font-medium text-slate-700">Display order<input className={inputClass} type="number" min="0" max="10000" step="1" value={form.sortOrder} onChange={(event) => update("sortOrder", event.target.value)} required /></label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-3">Short description<textarea className={inputClass} rows="2" maxLength="400" value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="What students can learn in this subject" /></label>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-3"><input type="checkbox" checked={form.isActive} onChange={(event) => update("isActive", event.target.checked)} className="h-4 w-4 accent-indigo-600" />Show this subject on the website and in registration forms</label>
      </div>
      <button type="submit" disabled={saving} className="mt-5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Saving..." : editingId ? "Update subject" : "Create subject"}</button>
    </form>}

    {loading ? <p className="mt-6 text-sm text-slate-500">Loading subjects...</p> : subjects.length ? <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
      <div className="max-h-[22rem] overflow-auto">
        <table className="w-full min-w-[720px] divide-y divide-slate-200 text-left text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 shadow-[0_1px_0_0_rgb(226,232,240)]"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Subject</th><th className="px-4 py-3">Public URL</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100 bg-white">{subjects.map((subject) => <tr key={subject._id} className="align-middle hover:bg-slate-50/70"><td className="px-4 py-3 font-semibold text-slate-500">{subject.sortOrder}</td><td className="px-4 py-3"><div className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 font-bold text-indigo-600">{subject.icon || "✦"}</span><div className="min-w-0"><strong className="text-slate-900">{subject.name}</strong>{subject.description && <p className="mt-1 max-w-md truncate text-xs text-slate-500">{subject.description}</p>}</div></div></td><td className="px-4 py-3 text-xs text-slate-500">/subjects/{subject.slug}</td><td className="px-4 py-3"><button type="button" onClick={() => toggleVisibility(subject)} className={`rounded-full px-3 py-1 text-xs font-semibold ${subject.isActive ? "admin-status-success" : "bg-amber-50 text-amber-700"}`} title="Change visibility">{subject.isActive ? "Active" : "Hidden"}</button></td><td className="px-4 py-3"><div className="flex justify-end gap-1.5"><AdminActionButton compact action="edit" label="Edit subject" data-focus-return={`edit-${subject._id}`} onClick={(event) => { rememberTrigger(event); startEdit(subject); }} /><AdminActionButton compact action="delete" label="Delete subject" onClick={() => setDeleteTarget(subject)} /></div></td></tr>)}</tbody>
        </table>
      </div>
    </div> : <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">No subjects added yet. Add the first subject to make it available on the website.</p>}

    <ConfirmationDialog open={Boolean(deleteTarget)} title="Delete subject?" message={deleteTarget ? `Delete “${deleteTarget.name}”? It will disappear from public pages and new registration forms. Existing student and tutor records will keep their historical subject value.` : ""} confirmLabel="Delete subject" busy={deleting} onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
  </section>;
}
