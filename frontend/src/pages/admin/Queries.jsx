import { useEffect, useState } from "react";
import { api, getApiError } from "../../services/api.js";
const Queries = () => {
  const [data, setData] = useState({ enquiries: [], total: 0 });
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  useEffect(() => {
    let active = true;
    api.get(`/homepage/enquiries?page=${page}`).then(({ data }) => { if (active) setData(data); }).catch((error) => { if (active) setMessage(getApiError(error, "Unable to load enquiries.")); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page]);
  const update = async (id, status) => {
    setSaving(id); setMessage("");
    try { const { data: result } = await api.patch(`/homepage/enquiries/${id}`, { status }); setData((current) => ({ ...current, enquiries: current.enquiries.map((item) => item._id === id ? result.enquiry : item) })); }
    catch (error) { setMessage(getApiError(error, "Unable to update enquiry.")); }
    finally { setSaving(null); }
  };
  const changePage = (value) => { setLoading(true); setMessage(""); setPage(value); };
  return <section className="rounded-2xl bg-white p-6 shadow-sm"><h1 className="text-2xl font-bold">Homepage enquiries</h1><p className="mt-2 text-sm text-slate-500">{data.total} requests · Follow up with parents and track their tutor search.</p>{message && <p role="alert" className="mt-4 text-red-700">{message}</p>}{loading ? <p className="mt-5">Loading enquiries…</p> : <div className="mt-6 space-y-4">{data.enquiries.map((item) => <article key={item._id} className="flex flex-wrap justify-between gap-5 rounded-xl border border-slate-200 p-5"><div><h2 className="font-bold">{item.classGrade} · {item.subject}</h2><p className="mt-2 text-sm text-slate-600">{item.location} · {item.tuitionMode} · {item.preferredTiming}</p><a className="mt-2 inline-block font-semibold text-indigo-600" href={`tel:${item.contactNumber}`}>{item.contactNumber}</a><p className="mt-2 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}{item.tutorId ? ` · Requested tutor profile: ${item.tutorId}` : ""}</p></div><label className="gw-label">Status<select disabled={saving === item._id} className="gw-input" value={item.status} onChange={(e) => update(item._id, e.target.value)}>{["new", "contacted", "matched", "closed"].map((status) => <option key={status}>{status}</option>)}</select></label></article>)}{!data.enquiries.length && <p className="text-slate-500">No enquiries yet.</p>}</div>}<div className="mt-6 flex items-center gap-4"><button disabled={loading || page === 1} onClick={() => changePage(page - 1)} className="disabled:opacity-40">Previous</button><span className="text-sm">Page {page}</span><button disabled={loading || page * 30 >= data.total} onClick={() => changePage(page + 1)} className="disabled:opacity-40">Next</button></div></section>;
};

export default Queries;
