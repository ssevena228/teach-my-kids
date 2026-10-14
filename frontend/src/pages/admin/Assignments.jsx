import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { createAssignment, getStudent } from "../../features/students/api.js";
import { listTutorOptions } from "../../features/tutors/api.js";
import { getApiError } from "../../services/api.js";

const homeTeachingMode = "Offline / At Student's Home";
const activeStatuses = new Set(["tutor_assigned", "demo_scheduled", "demo_rescheduled", "demo_completed", "awaiting_feedback", "tuition_started", "paused"]);

const Assignments = () => {
  const [searchParams] = useSearchParams();
  const studentId = searchParams.get("studentId") || "";
  const [student, setStudent] = useState(null);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [tutors, setTutors] = useState([]);
  const [query, setQuery] = useState("");
  const [selectedTutorId, setSelectedTutorId] = useState("");
  const [notes, setNotes] = useState("");
  const [loadedStudentId, setLoadedStudentId] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    if (!studentId) return undefined;
    let active = true;
    Promise.all([getStudent(studentId), listTutorOptions()]).then(([studentResponse, tutorResponse]) => {
      if (!active) return;
      const profile = studentResponse.data;
      setStudent(profile.student);
      setActiveAssignment((profile.assignments || []).find((assignment) => activeStatuses.has(assignment.status)) || null);
      setTutors((tutorResponse.data.tutors || []).filter((tutor) => tutor.teachingModes?.includes(homeTeachingMode)));
    }).catch((error) => {
      if (active) setMessage({ type: "error", text: getApiError(error, "Unable to load the tutor assignment page.") });
    }).finally(() => { if (active) setLoadedStudentId(studentId); });
    return () => { active = false; };
  }, [studentId]);

  const loading = Boolean(studentId) && loadedStudentId !== studentId;

  const filteredTutors = useMemo(() => {
    const term = query.trim().toLowerCase();
    const digits = query.replace(/\D/g, "");
    if (!term && !digits) return tutors;
    return tutors.filter((tutor) => tutor.fullName.toLowerCase().includes(term)
      || String(tutor._id).toLowerCase().includes(term)
      || (digits && String(tutor.mobileNumber).includes(digits)));
  }, [query, tutors]);

  const assign = async (event) => {
    event.preventDefault();
    if (!selectedTutorId || !student) return;
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const { data } = await createAssignment({
        studentId: student._id,
        tutorId: selectedTutorId,
        subjects: student.subjectSelection === "specific" ? student.subjects : [],
        tuitionMode: "Home Tuition",
        assignmentStatus: "tutor_assigned",
        notes,
        reopenEnquiry: ["not_interested", "closed"].includes(student.status),
      });
      setMessage({ type: "success", text: data.message });
      setActiveAssignment(data.assignment);
      setStudent((current) => ({ ...current, status: "teacher_assigned" }));
    } catch (error) {
      setMessage({ type: "error", text: getApiError(error, "Unable to assign this tutor.") });
    } finally { setSaving(false); }
  };

  return <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">Tutor Assignment</h1><p className="mt-2 text-sm text-slate-600">Search verified home-tuition teachers by name, unique ID or mobile number.</p></div><Link to="/admin/students" className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">← Students</Link></div>
    {message.text && <p role="status" className={`mt-4 rounded-lg px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{message.text}</p>}
    {!studentId ? <div className="mt-6 rounded-xl bg-amber-50 p-5 text-sm text-amber-800">Open a student enquiry and select <strong>Tutor Assignment</strong> from its status menu.</div> : loading ? <p className="mt-6 text-sm text-slate-500">Loading assignment details…</p> : student && <>
      <div className="mt-6 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3"><div><span className="text-xs font-bold uppercase tracking-wide text-slate-400">Student</span><p className="mt-1 font-semibold text-slate-900">{student.fullName}</p></div><div><span className="text-xs font-bold uppercase tracking-wide text-slate-400">Contact</span><p className="mt-1 text-sm text-slate-700">{student.contactNumber}</p></div><div><span className="text-xs font-bold uppercase tracking-wide text-slate-400">Location</span><p className="mt-1 text-sm text-slate-700">{[student.locality, student.city, student.pincode].filter(Boolean).join(", ")}</p></div></div>
      {activeAssignment ? <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="font-semibold text-emerald-900">A tutor is already assigned to this enquiry.</p><p className="mt-1 text-sm text-emerald-700">Use the student profile to view or change the current assignment.</p></div> : <form onSubmit={assign} className="mt-6">
        <label className="block text-sm font-semibold text-slate-700">Search teachers<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Teacher name, unique ID or phone number" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" /></label>
        <p className="mt-2 text-xs text-slate-500">{filteredTutors.length} matching verified home-tuition teacher{filteredTutors.length === 1 ? "" : "s"}</p>
        <div className="mt-4 grid max-h-[28rem] gap-3 overflow-y-auto pr-1 md:grid-cols-2">{filteredTutors.map((tutor) => <label key={tutor._id} className={`cursor-pointer rounded-xl border p-4 transition ${selectedTutorId === tutor._id ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100" : "border-slate-200 hover:border-indigo-300"}`}><span className="flex items-start gap-3"><input type="radio" name="tutor" value={tutor._id} checked={selectedTutorId === tutor._id} onChange={() => setSelectedTutorId(tutor._id)} className="mt-1 accent-indigo-600" /><span className="min-w-0"><strong className="block text-slate-900">{tutor.fullName}</strong><span className="mt-1 block text-sm text-slate-600">{tutor.mobileNumber}</span><span className="mt-1 block break-all text-xs text-slate-400">ID: {tutor._id}</span><span className="mt-2 block text-xs text-slate-500">{tutor.subjects.join(", ")} · {tutor.preferredLocations.join(", ")}</span></span></span></label>)}</div>
        {!filteredTutors.length && <p className="mt-4 rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">No teacher matches this search.</p>}
        <label className="mt-5 block text-sm font-semibold text-slate-700">Assignment note (optional)<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows="3" maxLength="1000" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" /></label>
        <div className="mt-5 flex flex-wrap items-center gap-3"><button type="submit" disabled={saving || !selectedTutorId} className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Assigning…" : "Assign selected teacher"}</button><span className="text-xs text-slate-500">Tuition mode: Home Tuition</span></div>
      </form>}
    </>}
  </section>;
};

export default Assignments;
