import { useEffect, useState } from "react";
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

const CareerVacanciesManager = () => {
  const [vacancies, setVacancies] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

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

  return (
    <section className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6">
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Career vacancies</h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-600">Add openings that appear on the public Career page.</p>
        </div>
        <button
          type="button"
          onClick={startCreate}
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
        <form onSubmit={save} className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 sm:mt-6 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-900">{editingId ? "Edit" : "Add"} vacancy</h3>
            <button type="button" onClick={closeForm} className="text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-800">Cancel</button>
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

      {loading ? (
        <p className="mt-6 text-xs sm:text-sm text-slate-500">Loading vacancies...</p>
      ) : (
        <div className="mt-6 space-y-3">
          {vacancies.length ? (
            vacancies.map((vacancy) => (
              <article key={vacancy._id} className="rounded-xl border border-slate-200 p-3 sm:p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 sm:text-lg">{vacancy.title}</h3>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600">
                      {vacancy.department || "General"} · {vacancy.location || "Remote"} · {vacancy.type || "Full-time"}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${vacancy.isActive ? "border border-emerald-200 bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                    {vacancy.isActive ? "Active" : "Hidden"}
                  </span>
                </div>

                <p className="mt-3 text-xs sm:text-sm text-slate-600">{vacancy.excerpt || vacancy.description}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {(vacancy.skills || []).map((skill) => (
                    <span key={skill} className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex gap-3 text-xs font-semibold">
                  <AdminActionButton action="edit" label="Edit vacancy" onClick={() => startEdit(vacancy)} />
                  <AdminActionButton action="delete" label="Delete vacancy" onClick={() => remove(vacancy)} />
                </div>
              </article>
            ))
          ) : (
            <p className="rounded-lg bg-slate-50 px-3 py-5 text-center text-xs sm:text-sm text-slate-500">No vacancies added yet.</p>
          )}
        </div>
      )}
    </section>
  );
};

export default CareerVacanciesManager;
