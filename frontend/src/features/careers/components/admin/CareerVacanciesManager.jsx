import useInlineEditorFocus from "../../../../components/admin/useInlineEditorFocus.js";
import { useEffect, useState } from "react";
import ClientDataTable from "../../../../components/admin/ClientDataTable.jsx";
import RecordTags from "../../../../components/admin/RecordTags.jsx";
import AdminActionButton from "../../../../components/admin/AdminActionButton.jsx";
import { getApiError } from "../../../../services/api.js";
import { createVacancy, deleteVacancy, listAdminVacancies, updateVacancy } from "../../api.js";

const emptyForm = {
  title: "",
  department: "",
  location: "",
  type: "Full-time",
  experience: "0+ years",
  excerpt: "",
  description: "",
  skills: "",
  isActive: true,
  sortOrder: 0,
};

const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs sm:text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const CareerVacanciesManager = ({ compact = false }) => {
  const [vacancies, setVacancies] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const { sectionRef, editorRef, rememberTrigger } = useInlineEditorFocus(open, editingId, !loading && !saving);

  const loadVacancies = async () => {
    setLoading(true);
    try {
      const { data } = await listAdminVacancies();
      setVacancies(data.vacancies || []);
    } catch (error) {
      setMessage({ type: "error", text: getApiError(error, "Unable to load vacancies.") });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    listAdminVacancies()
      .then(({ data }) => {
        if (mounted) setVacancies(data.vacancies || []);
      })
      .catch((error) => {
        if (mounted) setMessage({ type: "error", text: getApiError(error, "Unable to load vacancies.") });
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
      return () => { mounted = false; };
  }, []);

  const update = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setMessage({ type: "", text: "" });
    setOpen(true);
  };

  const startEdit = (vacancy) => {
    setEditingId(vacancy._id);
    setForm({ ...emptyForm, ...vacancy, skills: (vacancy.skills || []).join(", ") });
    setMessage({ type: "", text: "" });
    setOpen(true);
  };

  const closeForm = () => {
    setOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });

    const payload = { ...form, skills: form.skills };

    try {
      const request = editingId
        ? updateVacancy(editingId, payload)
        : createVacancy(payload);
      const { data } = await request;
      setMessage({ type: "success", text: data.message });
      closeForm();
      await loadVacancies();
    } catch (error) {
      setMessage({ type: "error", text: getApiError(error, "Unable to save vacancy.") });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (vacancy) => {
    if (!window.confirm(`Delete the vacancy “${vacancy.title}”?`)) return;
    try {
      const { data } = await deleteVacancy(vacancy._id);
      setMessage({ type: "success", text: data.message });
      await loadVacancies();
    } catch (error) {
      setMessage({ type: "error", text: getApiError(error, "Unable to delete vacancy.") });
    }
  };

  const columns = [
    { accessorKey: "title", header: "Vacancy", cell: ({ row }) => <div className="min-w-48 max-w-72 break-words [overflow-wrap:anywhere]"><strong className="font-semibold text-slate-900">{row.original.title}</strong><p className="mt-1 line-clamp-3 text-xs text-slate-500">{row.original.excerpt || row.original.description}</p></div> },
    { accessorKey: "location", header: "Location & type", cell: ({ row }) => <div className="min-w-36 max-w-56 break-words text-xs text-slate-600"><p className="font-medium text-slate-700">{row.original.department || "General"}</p><p className="mt-1">{row.original.location || "Remote"} · {row.original.type || "Full-time"}</p><p className="mt-1">{row.original.experience}</p></div> },
    { id: "skills", header: "Skills", enableSorting: false, cell: ({ row }) => <div className="min-w-40 max-w-64"><RecordTags items={row.original.skills || []} label="skills" /></div> },
    { accessorKey: "sortOrder", header: "Display order", cell: ({ getValue }) => <span className="text-xs text-slate-600">{getValue() ?? 0}</span> },
    { id: "status", header: "Status", enableSorting: false, cell: ({ row }) => <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${row.original.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{row.original.isActive ? "Active" : "Hidden"}</span> },
    { id: "actions", header: "Actions", enableSorting: false, cell: ({ row }) => <div className="flex gap-2"><AdminActionButton compact action="edit" disabled={saving} label={`Edit ${row.original.title}`} data-focus-return={`edit-${row.original._id}`} onClick={(event) => { rememberTrigger(event); startEdit(row.original); }} /><AdminActionButton compact action="delete" disabled={saving} label={`Delete ${row.original.title}`} onClick={() => remove(row.original)} /></div> },
  ];

  return (
    <section ref={sectionRef} tabIndex={-1} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6">
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Career vacancies</h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-600">Add openings that appear on the public Career page.</p>
        </div>
        <button
          type="button"
          data-focus-return="create" onClick={(event) => { rememberTrigger(event); startCreate(); }}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + Add vacancy
        </button>
      </div>

      {message.text && (
        <p
          role="status"
          className={`mt-4 rounded-lg px-4 py-3 text-xs sm:text-sm ${
            message.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </p>
      )}

      {open && (
        <form ref={editorRef} onSubmit={save} className="scroll-mt-24 mt-5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 sm:mt-6 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-900">{editingId ? "Edit" : "Add"} vacancy</h3>
            <button type="button" onClick={closeForm} aria-label="Close" title="Close" className="grid h-9 w-9 place-items-center rounded-lg text-xs sm:text-sm font-semibold text-slate-500 hover:bg-white hover:text-slate-800">✕</button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">
              Job title
              <input className={inputClass} value={form.title} onChange={(event) => update("title", event.target.value)} required />
            </label>

            <label className="text-xs sm:text-sm font-medium text-slate-700">
              Department
              <input className={inputClass} value={form.department} onChange={(event) => update("department", event.target.value)} />
            </label>

            <label className="text-xs sm:text-sm font-medium text-slate-700">
              Location
              <input className={inputClass} value={form.location} onChange={(event) => update("location", event.target.value)} required />
            </label>

            <label className="text-xs sm:text-sm font-medium text-slate-700">
              Type
              <input className={inputClass} value={form.type} onChange={(event) => update("type", event.target.value)} />
            </label>

            <label className="text-xs sm:text-sm font-medium text-slate-700">
              Experience
              <input className={inputClass} value={form.experience} onChange={(event) => update("experience", event.target.value)} />
            </label>

            <label className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">
              Short summary
              <textarea className={inputClass} rows="2" value={form.excerpt} onChange={(event) => update("excerpt", event.target.value)} />
            </label>

            <label className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">
              Full description
              <textarea className={inputClass} rows="5" value={form.description} onChange={(event) => update("description", event.target.value)} required />
            </label>

            <label className="text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">
              Skills (comma separated)
              <input className={inputClass} value={form.skills} onChange={(event) => update("skills", event.target.value)} />
            </label>

            <label className="text-xs sm:text-sm font-medium text-slate-700">
              Display order
              <input className={inputClass} type="number" min="0" value={form.sortOrder} onChange={(event) => update("sortOrder", Number(event.target.value))} />
            </label>

            <label className="flex items-center gap-2 pt-0 text-xs sm:pt-8 sm:text-sm font-medium text-slate-700">
              <input type="checkbox" checked={Boolean(form.isActive)} onChange={(event) => update("isActive", event.target.checked)} className="h-4 w-4 accent-indigo-600" />
              Active on the public site
            </label>
          </div>

          <button type="submit" disabled={saving} className="mt-5 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-white disabled:opacity-60">
            {saving ? "Saving..." : editingId ? "Update vacancy" : "Create vacancy"}
          </button>
        </form>
      )}

      <ClientDataTable compact={compact} columns={columns} data={vacancies} searchFields={["title", "department", "location", "type", "skills", "experience"]} searchPlaceholder="Search vacancy, department, location or skill…" loading={loading} emptyMessage="No vacancies added yet." />
    </section>
  );
};

export default CareerVacanciesManager;
