import ToastMessage from "../../../../components/ui/toast/ToastMessage.jsx";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTutor } from "../../api.js";
import { getApiError } from "../../../../services/api.js";

export default function TutorSuspensionGuidance({ tutorId }) {
  const [assignments, setAssignments] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => getTutor(tutorId, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) { setAssignments(data.assignments.filter((item) => item.active)); setError(""); } })
      .catch((err) => { if (!controller.signal.aborted) setError(getApiError(err, "Unable to check assigned students.")); });
    refresh(); window.addEventListener("focus", refresh);
    return () => { controller.abort(); window.removeEventListener("focus", refresh); };
  }, [tutorId]);
  if (error) return <ToastMessage message={error} />;
  if (!assignments) return <p role="status" className="text-sm text-slate-500">Checking assigned students…</p>;
  if (!assignments.length) return <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">No active students remain. You can now save this status change.</p>;
  return <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
    <p className="font-semibold">Reassign students before restricting this teacher</p>
    <p className="mt-1">This teacher has {assignments.length} active student assignment{assignments.length === 1 ? "" : "s"}. Reassign every student, then return here to change verification or portal access.</p>
    <ul className="mt-3 space-y-2">{assignments.map((assignment) => {
      const student = assignment.studentEnquiryId;
      return <li key={assignment._id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3">
        <div><Link className="font-mono text-xs font-bold text-indigo-700 underline" to={`/admin/students?studentId=${student._id}`}>{student.portalId || student._id}</Link><p className="mt-1 text-xs">{student.fullName}</p></div>
        <Link className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white" to={`/admin/students?studentId=${student._id}&reassign=1`}>Reassign teacher</Link>
      </li>;
    })}</ul>
  </div>;
}
