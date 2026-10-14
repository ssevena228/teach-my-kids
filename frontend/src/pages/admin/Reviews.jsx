import { useEffect, useMemo, useRef, useState } from "react";
import Select from "../../components/ui/Select.jsx";
import AdminActionButton from "../../components/admin/AdminActionButton.jsx";
import ConfirmationDialog from "../../components/admin/ConfirmationDialog.jsx";
import { getApiError } from "../../services/api.js";
import { createReview, deleteReview as deleteReviewRequest, listAdminReviews, updateReview } from "../../features/homepage/api.js";
import { useClasses } from "../../features/classes/hooks/useClasses.js";

const emptyReview = { name: "", classGrade: "", location: "", rating: 5, review: "", consentConfirmed: false, isPublished: false };

const Reviews = () => {
  const [reviews, setReviews] = useState([]);
  const { classes, loading: classesLoading, error: classesError } = useClasses();
  const [form, setForm] = useState(emptyReview);
  const activeClassNames = classes.map((item) => item.name);
  const classOptions = [...activeClassNames, ...(form.classGrade && !activeClassNames.includes(form.classGrade) ? [form.classGrade] : [])];
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState({ type: "", message: "" });
  const formRef = useRef(null);

  useEffect(() => {
    listAdminReviews()
      .then(({ data }) => setReviews(data.reviews || []))
      .catch((error) => setNotice({ type: "error", message: getApiError(error, "Unable to load reviews.") }))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => ({ all: reviews.length, published: reviews.filter((item) => item.isPublished).length, draft: reviews.filter((item) => !item.isPublished).length }), [reviews]);
  const visibleReviews = useMemo(() => reviews.filter((item) => filter === "all" || (filter === "published" ? item.isPublished : !item.isPublished)), [filter, reviews]);

  const updateField = (key, value) => setForm((current) => ({ ...current, [key]: value, ...(key === "consentConfirmed" && !value ? { isPublished: false } : {}) }));
  const scrollToForm = () => requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  const openCreate = () => {
    setEditingId(null); setForm(emptyReview); setShowForm(true); setNotice({ type: "", message: "" }); scrollToForm();
  };
  const openEdit = (item) => {
    setEditingId(item._id); setForm({ ...emptyReview, ...item }); setShowForm(true); setNotice({ type: "", message: "" }); scrollToForm();
  };
  const closeForm = () => { setShowForm(false); setEditingId(null); setForm(emptyReview); };

  const submitReview = async (event) => {
    event.preventDefault(); setSaving(true); setNotice({ type: "", message: "" });
    try {
      if (editingId) {
        const { data } = await updateReview(editingId, form);
        setReviews((current) => current.map((item) => item._id === editingId ? data.review : item));
        closeForm();
        setNotice({ type: "success", message: data.message });
      } else {
        const { data } = await createReview(form);
        setReviews((current) => [...current, data.review]);
        setForm(emptyReview);
        setNotice({ type: "success", message: `${data.message} You can add another review below.` });
      }
    } catch (error) { setNotice({ type: "error", message: getApiError(error, "Unable to save the review.") }); }
    finally { setSaving(false); }
  };

  const deleteReview = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      const { data } = await deleteReviewRequest(deleting._id);
      setReviews((current) => current.filter((item) => item._id !== deleting._id));
      setDeleting(null); setNotice({ type: "success", message: data.message });
    } catch (error) { setNotice({ type: "error", message: getApiError(error, "Unable to delete the review.") }); setDeleting(null); }
    finally { setSaving(false); }
  };

  return <div className="space-y-6">
    <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-4 text-white shadow-sm sm:p-8">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-indigo-100">Website content</p><h1 className="mt-2 text-2xl font-bold sm:text-3xl">Parent reviews</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100">Add genuine feedback, manage permission, and control what appears on the homepage.</p></div><button type="button" onClick={openCreate} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-lg shadow-indigo-950/20 transition hover:bg-indigo-50"><span aria-hidden="true" className="text-xl leading-none">+</span> Add review</button></div>
      <div className="mt-7 grid grid-cols-3 gap-3 sm:max-w-lg">{[["All", counts.all], ["Published", counts.published], ["Drafts", counts.draft]].map(([label, value]) => <div key={label} className="rounded-xl bg-white/10 px-3 py-3 backdrop-blur-sm"><strong className="block text-xl">{value}</strong><span className="text-xs text-indigo-100">{label}</span></div>)}</div>
    </section>

    {notice.message && <div role="status" className={`rounded-xl border p-4 text-sm ${notice.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{notice.message}</div>}

    {showForm && <section ref={formRef} className="scroll-mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <div className="flex items-start justify-between gap-4"><div><h2 className="text-xl font-bold text-slate-950">{editingId ? "Edit review" : "Add a new review"}</h2><p className="mt-1 text-sm text-slate-500">Fields marked with * are required.</p></div><button type="button" onClick={closeForm} disabled={saving} aria-label="Close review form" className="grid h-9 w-9 place-items-center rounded-lg text-xl text-slate-500 hover:bg-slate-100">×</button></div>
      <form onSubmit={submitReview} className="mt-6 grid gap-5 sm:grid-cols-2">
        <label className="gw-label">Parent name *<input autoFocus required maxLength={100} className="gw-input" value={form.name} onChange={(event) => updateField("name", event.target.value)} placeholder="e.g. Priya Sharma" /></label>
        <label className="gw-label">Student&apos;s class *<Select required className="gw-input" value={form.classGrade} onChange={(event) => updateField("classGrade", event.target.value)} disabled={classesLoading}><option value="">{classesLoading ? "Loading classes..." : "Select class"}</option>{classOptions.map((item) => <option key={item}>{item}</option>)}</Select>{classesError && <span role="alert" className="mt-1 block text-xs font-normal text-red-600">{classesError}</span>}</label>
        <label className="gw-label">Location <span className="font-normal text-slate-400">(optional)</span><input maxLength={100} className="gw-input" value={form.location} onChange={(event) => updateField("location", event.target.value)} placeholder="e.g. Lucknow" /></label>
        <label className="gw-label">Rating *<Select required className="gw-input" value={form.rating} onChange={(event) => updateField("rating", Number(event.target.value))}>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{"★".repeat(rating)} ({rating}/5)</option>)}</Select></label>
        <label className="gw-label sm:col-span-2">Review *<textarea required rows={5} maxLength={1000} className="gw-input resize-y" value={form.review} onChange={(event) => updateField("review", event.target.value)} placeholder="Write the parent's feedback here…" /><span className="mt-1 block text-right text-[11px] font-normal text-slate-400">{form.review.length}/1000</span></label>
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
          <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700"><input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600" checked={form.consentConfirmed} onChange={(event) => updateField("consentConfirmed", event.target.checked)} /><span><strong className="block font-semibold text-slate-900">Publication permission confirmed</strong>The parent has allowed this feedback to be displayed publicly.</span></label>
          <label className={`flex items-start gap-3 text-sm ${form.consentConfirmed ? "cursor-pointer text-slate-700" : "cursor-not-allowed text-slate-400"}`}><input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600" disabled={!form.consentConfirmed} checked={form.isPublished} onChange={(event) => updateField("isPublished", event.target.checked)} /><span><strong className="block font-semibold">Publish on homepage</strong>{form.consentConfirmed ? "The review will be visible as soon as it is saved." : "Confirm permission before publishing."}</span></label>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:col-span-2 sm:flex-row sm:justify-end"><button type="button" onClick={closeForm} disabled={saving} aria-label="Close" title="Close" className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">✕</button><button type="submit" disabled={saving} className="gw-button">{saving ? "Saving…" : editingId ? "Save changes" : "Add review"}</button></div>
      </form>
    </section>}

    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="text-lg font-bold text-slate-950">Review library</h2><p className="mt-1 text-sm text-slate-500">Published reviews appear on the public homepage.</p></div><div className="grid w-full grid-cols-3 self-start rounded-xl bg-slate-100 p-1 sm:inline-flex sm:w-auto" aria-label="Filter reviews">{[["all", "All"], ["published", "Published"], ["draft", "Drafts"]].map(([value, label]) => <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value} className={`rounded-lg px-1.5 py-2 text-[11px] sm:px-3 sm:text-xs font-semibold transition ${filter === value ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>{label} ({counts[value]})</button>)}</div></div>
      {loading ? <p className="py-12 text-center text-sm text-slate-500">Loading reviews…</p> : visibleReviews.length ? <div className="mt-6 grid gap-4 lg:grid-cols-2">{visibleReviews.map((item) => <article key={item._id} className="flex flex-col rounded-2xl border border-slate-200 p-5 transition hover:border-indigo-200 hover:shadow-sm"><div className="flex items-start justify-between gap-4"><div><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${item.isPublished ? "border border-emerald-200 bg-emerald-100 text-emerald-800" : "bg-amber-50 text-amber-700"}`}>{item.isPublished ? "Published" : "Draft"}</span><p className="mt-3 text-amber-500" aria-label={`${item.rating} out of 5 stars`}>{"★".repeat(item.rating)}<span className="text-slate-200">{"★".repeat(5 - item.rating)}</span></p></div><div className="flex gap-2"><AdminActionButton action="edit" label="Edit review" onClick={() => openEdit(item)} /><AdminActionButton action="delete" label="Delete review" onClick={() => setDeleting(item)} /></div></div><blockquote className="mt-4 flex-1 text-sm leading-6 text-slate-700">“{item.review}”</blockquote><div className="mt-5 border-t border-slate-100 pt-4"><strong className="block text-sm text-slate-900">{item.name}</strong><span className="text-xs text-slate-500">{item.classGrade}{item.location ? ` · ${item.location}` : ""}</span>{!item.consentConfirmed && <span className="mt-2 block text-xs font-medium text-amber-700">Permission not confirmed</span>}</div></article>)}</div> : <div className="mt-6 rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-indigo-50 text-2xl text-indigo-600" aria-hidden="true">☆</div><h3 className="mt-4 font-semibold text-slate-900">{reviews.length ? "No reviews in this filter" : "No reviews yet"}</h3><p className="mt-1 text-sm text-slate-500">{reviews.length ? "Choose another filter to see your reviews." : "Add the first parent review to get started."}</p>{!reviews.length && <button type="button" onClick={openCreate} className="mt-5 text-sm font-bold text-indigo-600 hover:text-indigo-800">+ Add first review</button>}</div>}
    </section>
    <ConfirmationDialog open={Boolean(deleting)} title="Delete this review?" message={`This will permanently remove ${deleting?.name || "this parent's"} review from the admin and homepage.`} confirmLabel="Delete review" busy={saving} onConfirm={deleteReview} onCancel={() => setDeleting(null)} />
  </div>;
};

export default Reviews;
