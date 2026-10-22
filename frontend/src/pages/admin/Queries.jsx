import useToastMessage from "../../components/ui/toast/useToastMessage.js";
import { useEffect, useState } from "react";
import Select from "../../components/ui/Select.jsx";
import { getApiError } from "../../services/api.js";
import { listEnquiries, updateEnquiryStatus } from "../../features/enquiries/api.js";
const Queries = () => {
  const [data, setData] = useState({ enquiries: [], total: 0 });
  const [page, setPage] = useState(1);
  const [, setMessage] = useToastMessage("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  useEffect(() => {
    let active = true;
    listEnquiries(page).then(({ data }) => { if (active) setData(data); }).catch((error) => { if (active) setMessage(getApiError(error, "Unable to load enquiries."), "error"); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, setMessage]);
  const update = async (id, status) => {
    setSaving(id); setMessage("");
    try { const { data: result } = await updateEnquiryStatus(id, status); setData((current) => ({ ...current, enquiries: current.enquiries.map((item) => item._id === id ? result.enquiry : item) })); }
    catch (error) { setMessage(getApiError(error, "Unable to update enquiry."), "error"); }
    finally { setSaving(null); }
  };
  const changePage = (value) => { setLoading(true); setMessage(""); setPage(value); };
  return <section className="rounded-2xl bg-white p-3 shadow-sm sm:p-6"><h1 className="text-2xl font-bold">Homepage enquiries</h1><p className="mt-2 text-sm text-slate-500">{data.total} requests · Follow up with parents and track their tutor search.</p>{loading ? <p className="mt-5">Loading enquiries…</p> : <div className="mt-6 space-y-4">{data.enquiries.map((item) => <article key={item._id} className="flex min-w-0 flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:flex-wrap sm:justify-between sm:p-5"><div className="min-w-0"><h2 className="break-words font-bold">{item.classGrade} · {item.subject}</h2><p className="mt-2 text-sm text-slate-600">{item.location} · {item.tuitionMode} · {item.preferredTiming}</p><a className="mt-2 inline-block font-semibold text-indigo-600" href={`tel:${item.contactNumber}`}>{item.contactNumber}</a><p className="mt-2 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}{item.tutorId ? ` · Requested tutor profile: ${item.tutorId}` : ""}</p></div><label className="gw-label w-full sm:w-48">Status<Select disabled={saving === item._id} className="gw-input" value={item.status} onChange={(e) => update(item._id, e.target.value)}>{["new", "contacted", "matched", "closed"].map((status) => <option key={status}>{status}</option>)}</Select></label></article>)}{!data.enquiries.length && <p className="text-slate-500">No enquiries yet.</p>}</div>}<div className="mt-6 flex items-center justify-between gap-3 sm:justify-start sm:gap-4"><button disabled={loading || page === 1} onClick={() => changePage(page - 1)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-40">Previous</button><span className="text-sm">Page {page}</span><button disabled={loading || page * 30 >= data.total} onClick={() => changePage(page + 1)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-40">Next</button></div></section>;
};

export default Queries;
