import useInlineEditorFocus from "../../components/admin/useInlineEditorFocus.js";
import { useEffect, useMemo, useState } from "react";
import Select from "../../components/ui/Select.jsx";
import AdminActionButton from "../../components/admin/AdminActionButton.jsx";
import DataTable from "../../components/admin/DataTable.jsx";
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
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 });
  const [sorting, setSorting] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState({ type: "", message: "" });
  const { sectionRef, editorRef, rememberTrigger } = useInlineEditorFocus(showForm, editingId, !loading && !saving);

  useEffect(() => {
    listAdminReviews()
      .then(({ data }) => setReviews(data.reviews || []))
      .catch((error) => setNotice({ type: "error", message: getApiError(error, "Unable to load reviews.") }))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => ({ all: reviews.length, published: reviews.filter((item) => item.isPublished).length, draft: reviews.filter((item) => !item.isPublished).length }), [reviews]);
  const visibleReviews = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reviews.filter((item) => (filter === "all" || (filter === "published" ? item.isPublished : !item.isPublished))
      && (!term || [item.name, item.classGrade, item.location, item.review].some((value) => String(value || "").toLowerCase().includes(term))));
  }, [filter, reviews, search]);

  const sortedReviews = useMemo(() => {
    const sort = sorting[0];
    if (!sort) return visibleReviews;
    return [...visibleReviews].sort((a, b) => {
      const left = a[sort.id];
      const right = b[sort.id];
      const comparison = typeof left === "number" && typeof right === "number"
        ? left - right : String(left ?? "").localeCompare(String(right ?? ""), undefined, { numeric: true, sensitivity: "base" });
      return sort.desc ? -comparison : comparison;
    });
  }, [visibleReviews, sorting]);
  const pageIndex = Math.min(pagination.pageIndex, Math.max(0, Math.ceil(sortedReviews.length / pagination.pageSize) - 1));
  const pageReviews = sortedReviews.slice(pageIndex * pagination.pageSize, (pageIndex + 1) * pagination.pageSize);
  const resetPage = () => setPagination((current) => ({ ...current, pageIndex: 0 }));

  const updateField = (key, value) => setForm((current) => ({ ...current, [key]: value, ...(key === "consentConfirmed" && !value ? { isPublished: false } : {}) }));
  const openCreate = () => {
    setEditingId(null); setForm(emptyReview); setShowForm(true); setNotice({ type: "", message: "" });
  };
  const openEdit = (item) => {
    setEditingId(item._id); setForm({ ...emptyReview, ...item }); setShowForm(true); setNotice({ type: "", message: "" });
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

  const columns = [
    { accessorKey: "name", header: "Parent", cell: ({ row }) => <div className="min-w-36 max-w-48 break-words [overflow-wrap:anywhere]"><strong className="font-semibold text-slate-900">{row.original.name}</strong><p className="mt-1 text-xs text-slate-500">{row.original.classGrade}</p></div> },
    { accessorKey: "location", header: "Location", cell: ({ getValue }) => <p className="min-w-28 max-w-44 whitespace-pre-wrap break-words text-xs text-slate-600 [overflow-wrap:anywhere]">{getValue() || "Not provided"}</p> },
    { accessorKey: "review", header: "Review", enableSorting: false, cell: ({ getValue }) => <p className="min-w-60 max-w-md whitespace-pre-wrap break-words text-xs leading-6 text-slate-700 [overflow-wrap:anywhere]">{getValue()}</p> },
    { accessorKey: "rating", header: "Rating", cell: ({ getValue }) => <span className="whitespace-nowrap text-xs font-semibold text-slate-700" aria-label={`${getValue()} out of 5 stars`}><span aria-hidden="true" className="mr-1 text-amber-500">★</span>{getValue()}/5</span> },
    { id: "status", header: "Status", enableSorting: false, cell: ({ row }) => <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${row.original.isPublished ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{row.original.isPublished ? "Published" : "Draft"}</span> },
    { id: "permission", header: "Permission", enableSorting: false, cell: ({ row }) => <span className={`block min-w-28 text-xs ${row.original.consentConfirmed ? "text-slate-500" : "text-amber-700"}`}>{row.original.consentConfirmed ? "✓ Confirmed" : "Not confirmed"}</span> },
    { id: "actions", header: "Actions", enableSorting: false, cell: ({ row }) => <div className="flex gap-2"><AdminActionButton compact action="edit" disabled={saving} label={`Edit review by ${row.original.name}`} data-focus-return={`edit-${row.original._id}`} onClick={(event) => { rememberTrigger(event); openEdit(row.original); }} /><AdminActionButton compact action="delete" disabled={saving} label={`Delete review by ${row.original.name}`} onClick={() => setDeleting(row.original)} /></div> },
  ];

  return <div ref={sectionRef} tabIndex={-1} className="reviews-workspace min-w-0 space-y-5">
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-indigo-600">Website content / Testimonials</p><h1 className="mt-2 text-2xl font-bold text-slate-950">Parent reviews</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Manage parent feedback and choose the stories families see on your homepage.</p></div>
        <button type="button" data-focus-return="create" onClick={(event) => { rememberTrigger(event); openCreate(); }} disabled={saving} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"><span aria-hidden="true" className="text-lg">+</span>Add review</button>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-2 border-t border-slate-100 pt-5 sm:gap-4" aria-label="Review overview">
        {[["Total reviews", counts.all, "bg-indigo-50 text-indigo-700"], ["Published", counts.published, "bg-emerald-50 text-emerald-700"], ["Drafts", counts.draft, "bg-amber-50 text-amber-700"]].map(([label, value, tone]) => <div key={label} className={`flex min-w-0 items-center justify-between gap-1.5 rounded-xl p-3 text-[11px] sm:p-4 sm:text-xs ${tone}`}><span className="min-w-0 font-medium">{label}</span><strong className="shrink-0 font-semibold">{loading ? "—" : value}</strong></div>)}
      </div>
    </section>

    {notice.message && <div role="status" className={`rounded-xl border p-4 text-sm ${notice.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{notice.message}</div>}

    {showForm && <section ref={editorRef} className="scroll-mt-24 rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-4"><div><h2 className="text-xl font-bold text-slate-950">{editingId ? "Edit review" : "Add a new review"}</h2><p className="mt-1 text-sm text-slate-500">Fields marked with * are required.</p></div><button type="button" onClick={closeForm} disabled={saving} aria-label="Close review form" className="grid h-9 w-9 place-items-center rounded-lg text-xl text-slate-500 hover:bg-slate-100">×</button></div>
      <form onSubmit={submitReview} className="mt-6 grid gap-4 sm:grid-cols-2">
        <fieldset disabled={saving} className="contents">
        <label className="gw-label">Parent name *<input required maxLength={100} className="gw-input" value={form.name} onChange={(event) => updateField("name", event.target.value)} placeholder="e.g. Priya Sharma" /></label>
        <label className="gw-label">Student&apos;s class *<Select required className="gw-input" value={form.classGrade} onChange={(event) => updateField("classGrade", event.target.value)} disabled={classesLoading}><option value="">{classesLoading ? "Loading classes..." : "Select class"}</option>{classOptions.map((item) => <option key={item}>{item}</option>)}</Select>{classesError && <span role="alert" className="mt-1 block text-xs font-normal text-red-600">{classesError}</span>}</label>
        <label className="gw-label">Location <span className="font-normal text-slate-400">(optional)</span><input maxLength={100} className="gw-input" value={form.location} onChange={(event) => updateField("location", event.target.value)} placeholder="e.g. Lucknow" /></label>
        <label className="gw-label">Rating *<Select required className="gw-input" value={form.rating} onChange={(event) => updateField("rating", Number(event.target.value))}>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{"★".repeat(rating)} ({rating}/5)</option>)}</Select></label>
        <label className="gw-label sm:col-span-2">Review *<textarea required rows={5} maxLength={1000} className="gw-input resize-y" value={form.review} onChange={(event) => updateField("review", event.target.value)} placeholder="Write the parent's feedback here…" /><span className="mt-1 block text-right text-[11px] font-normal text-slate-400">{form.review.length}/1000</span></label>
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
          <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700"><input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600" checked={form.consentConfirmed} onChange={(event) => updateField("consentConfirmed", event.target.checked)} /><span><strong className="block font-semibold text-slate-900">Publication permission confirmed</strong>The parent has allowed this feedback to be displayed publicly.</span></label>
          <label className={`flex items-start gap-3 text-sm ${form.consentConfirmed ? "cursor-pointer text-slate-700" : "cursor-not-allowed text-slate-400"}`}><input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600" disabled={!form.consentConfirmed} checked={form.isPublished} onChange={(event) => updateField("isPublished", event.target.checked)} /><span><strong className="block font-semibold">Publish on homepage</strong>{form.consentConfirmed ? "The review will be visible as soon as it is saved." : "Confirm permission before publishing."}</span></label>
        </div>
        </fieldset>
        <div className="flex flex-col-reverse gap-3 sm:col-span-2 sm:flex-row sm:justify-end"><button type="button" onClick={closeForm} disabled={saving} aria-label="Cancel editing review" className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button><button type="submit" disabled={saving} className="gw-button">{saving ? "Saving…" : editingId ? "Save changes" : "Add review"}</button></div>
      </form>
    </section>}

    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5 lg:p-6" aria-labelledby="review-library-title">
      <h2 id="review-library-title" className="text-lg font-bold text-slate-950">Review library</h2>
      <p className="mt-1 text-xs leading-5 text-slate-500">Published reviews are visible on the homepage. Drafts stay private.</p>
      <DataTable
        columns={columns}
        data={pageReviews}
        totalRows={sortedReviews.length}
        pagination={{ ...pagination, pageIndex }}
        onPaginationChange={setPagination}
        sorting={sorting}
        onSortingChange={setSorting}
        search={search}
        onSearchChange={(value) => { setSearch(value); resetPage(); }}
        searchPlaceholder="Search parent, class, location or feedback…"
        filters={<label className="block min-w-0 sm:w-48"><span className="mb-1.5 block text-xs font-semibold text-slate-500">Publication status</span><Select value={filter} onChange={(event) => { setFilter(event.target.value); resetPage(); }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"><option value="all">All ({counts.all})</option><option value="published">Published ({counts.published})</option><option value="draft">Drafts ({counts.draft})</option></Select></label>}
        loading={loading}
        emptyMessage={reviews.length ? "No reviews match your search or filter." : "No reviews yet. Add your first parent review above."}
      />
    </section>
    <ConfirmationDialog open={Boolean(deleting)} title="Delete this review?" message={`This will permanently remove ${deleting?.name || "this parent's"} review from the admin and homepage.`} confirmLabel="Delete review" busy={saving} onConfirm={deleteReview} onCancel={() => setDeleting(null)} />
  </div>;
};

export default Reviews;
