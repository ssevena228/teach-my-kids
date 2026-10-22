import useToastMessage from "../../../../components/ui/toast/useToastMessage.js";
import AssignmentFeeBreakdown from "../AssignmentFeeBreakdown.jsx";
import { useEffect, useMemo, useRef, useState } from "react";
import Select from "../../../../components/ui/Select.jsx";
import { getApiError } from "../../../../services/api.js";
import { createAssignment, getStudent, reassignStudent, updateStudentStatus } from "../../api.js";
import { listTutorOptions } from "../../../tutors/api.js";
import { studentStatuses } from "../../constants.js";
import { statusLabel } from "../../../../utils/options.js";
import AdminDrawer from "../../../../components/admin/AdminDrawer.jsx";
import Detail from "../../../../components/admin/profile/ProfileDetail.jsx";
import CommercialFields from "./CommercialFields.jsx";
import StatusHistory from "../../../../components/admin/profile/StatusHistory.jsx";
import { useNavigate } from "react-router-dom";
import PortalAccessCard from "../../../portal/components/admin/PortalAccessCard.jsx";

const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const activeStatuses = new Set(["tutor_assigned", "demo_scheduled", "demo_rescheduled", "demo_completed", "awaiting_feedback", "tuition_started", "paused"]);
const closedStatuses = new Set(["not_interested", "closed"]);
const assignmentRequiredStatuses = new Set(["teacher_assigned", "demo_scheduled", "demo_completed", "tuition_started"]);
const tuitionModes = ["Home Tuition"];
const tutorModeToTuitionMode = { "Offline / At Student's Home": "Home Tuition" };
const titleCase = (value) => value === "tutor_shortlisting" ? "Searching Teacher" : String(value || "").replaceAll(":", " · ").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const dateValue = (value) => value ? new Date(value).toISOString().slice(0, 10) : "";
const todayValue = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};
const currency = (value) => value == null ? "Not recorded" : `₹${Number(value).toLocaleString("en-IN")}`;
const commercialDefaults = { gstRate: 18, gstMode: "exclusive", tuitionStartedAt: "", agreedFee: "", tutorFee: "", feeCycle: "monthly", tutorCommission: "", commissionCycle: "one_time", commissionNotes: "" };



const reassignmentDefaults = (assignment) => ({
  tutorId: "", tuitionMode: "Home Tuition", effectiveFrom: todayValue(), reason: "",
  tuitionStartedAt: dateValue(assignment.tuitionStartedAt), agreedFee: assignment.agreedFee ?? "",
  tutorFee: "", feeCycle: assignment.feeCycle || "monthly", tutorCommission: "",
  gstRate: assignment.agreedFee != null ? assignment.gstRate ?? 0 : 18, gstMode: assignment.gstMode || "exclusive",
  commissionCycle: "one_time", commissionNotes: "",
});

const StudentProfileDrawer = ({ studentId, requestedStatus = null, focusAssignment = false, focusReassignment = false, onClose, onUpdated }) => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [tutors, setTutors] = useState([]);
  const [version, setVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useToastMessage({ type: "", text: "" });
  const [reassignOpen, setReassignOpen] = useState(false);
  const [assignmentFocused, setAssignmentFocused] = useState(false);
  const [tutorQuery, setTutorQuery] = useState("");
  const assignmentSectionRef = useRef(null);
  const statusSectionRef = useRef(null);
  const tutorSearchRef = useRef(null);
  const reassignmentOpened = useRef(false);
  const [statusForm, setStatusForm] = useState({ status: "new", nextFollowUpAt: "", demoScheduledAt: "", note: "", ...commercialDefaults });
  const [assignmentForm, setAssignmentForm] = useState({ tutorId: "", tuitionMode: "Home Tuition", assignmentStatus: "tutor_assigned", demoScheduledAt: "", notes: "", ...commercialDefaults });
  const [reassignForm, setReassignForm] = useState({ tutorId: "", tuitionMode: "Home Tuition", effectiveFrom: "", reason: "", ...commercialDefaults });

  useEffect(() => {
    if (!studentId) return undefined;
    const controller = new AbortController();
    Promise.all([
      getStudent(studentId, { signal: controller.signal }),
      listTutorOptions({ signal: controller.signal }),
    ]).then(([profileResponse, tutorResponse]) => {
      const result = profileResponse.data;
      const assignment = result.assignments.find((item) => activeStatuses.has(item.status));
      setProfile(result);
      setTutors(tutorResponse.data.tutors);
      setTutorQuery("");
      setReassignOpen(false);
      if (focusReassignment && assignment && !reassignmentOpened.current) {
        reassignmentOpened.current = true;
        setReassignForm(reassignmentDefaults(assignment));
        setReassignOpen(true);
        window.requestAnimationFrame(() => assignmentSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
      setStatusForm({
        status: requestedStatus || result.student.status,
        nextFollowUpAt: result.student.nextFollowUpAt ? new Date(result.student.nextFollowUpAt).toISOString().slice(0, 16) : "",
        demoScheduledAt: assignment?.demoScheduledAt ? new Date(assignment.demoScheduledAt).toISOString().slice(0, 16) : "",
        note: "", tuitionStartedAt: dateValue(assignment?.tuitionStartedAt),
        agreedFee: assignment?.agreedFee ?? "", tutorFee: assignment?.tutorFee ?? "", feeCycle: assignment?.feeCycle || "monthly",
        gstRate: assignment?.agreedFee != null ? assignment.gstRate ?? 0 : 18, gstMode: assignment?.gstMode || "exclusive",
        tutorCommission: assignment?.tutorCommission ?? "", commissionCycle: assignment?.commissionCycle || "one_time", commissionNotes: assignment?.commissionNotes || "",
      });
      setAssignmentForm({
        tutorId: "", tuitionMode: "Home Tuition",
        assignmentStatus: requestedStatus || (result.student.status === "tuition_started" ? "tuition_started" : "tutor_assigned"),
        demoScheduledAt: "", notes: "", ...commercialDefaults,
      });
      if (requestedStatus) {
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
          const section = assignment ? statusSectionRef.current : assignmentSectionRef.current;
          const date = section?.querySelector('input[type="date"], input[type="datetime-local"][required]');
          (date || section)?.scrollIntoView({ behavior: "smooth", block: "center" });
          date?.focus({ preventScroll: true });
        }));
      }
      if (focusAssignment && !assignment && !requestedStatus) {
        setAssignmentFocused(true);
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
          assignmentSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          tutorSearchRef.current?.focus({ preventScroll: true });
        }));
      }
    }).catch((error) => {
      if (error.code !== "ERR_CANCELED") setMessage(getApiError(error, "Unable to load student profile."), "error");
    });
    return () => controller.abort();
  }, [focusAssignment, focusReassignment, requestedStatus, setMessage, studentId, version]);

  const saveStatus = async (event) => {
    event.preventDefault(); setSaving(true); setMessage({ type: "", text: "" });
    try {
      const { data } = await updateStudentStatus(studentId, statusForm);
      setMessage({ type: "success", text: data.message }); setVersion((value) => value + 1); onUpdated();
    } catch (error) { setMessage(getApiError(error, "Unable to update status."), "error"); }
    finally { setSaving(false); }
  };

  const assignTutor = async (event) => {
    event.preventDefault(); setSaving(true); setMessage({ type: "", text: "" });
    try {
      const { data } = await createAssignment({
        ...assignmentForm, studentId, reopenEnquiry: closedStatuses.has(profile.student.status),
        subjects: profile.student.subjectSelection === "all" ? [] : profile.student.subjects,
      });
      setMessage({ type: "success", text: data.message }); setVersion((value) => value + 1); onUpdated();
    } catch (error) { setMessage(getApiError(error, "Unable to assign tutor."), "error"); }
    finally { setSaving(false); }
  };

  const reassignTutor = async (event) => {
    event.preventDefault(); setSaving(true); setMessage({ type: "", text: "" });
    try {
      const { data } = await reassignStudent(activeAssignment._id, reassignForm);
      setMessage({ type: "success", text: data.message }); setReassignOpen(false); setVersion((value) => value + 1); onUpdated();
    } catch (error) { setMessage(getApiError(error, "Unable to change tutor."), "error"); }
    finally { setSaving(false); }
  };

  const activeAssignment = profile?.assignments.find((assignment) => activeStatuses.has(assignment.status));
  const currentProfile = profile?.student?._id === studentId ? profile : null;
  const filteredTutors = useMemo(() => {
    const term = tutorQuery.trim().toLowerCase();
    const digits = tutorQuery.replace(/\D/g, "");
    if (!term && !digits) return tutors;
    return tutors.filter((tutor) => tutor.fullName.toLowerCase().includes(term)
      || String(tutor._id).toLowerCase().includes(term)
      || (digits && String(tutor.mobileNumber).includes(digits)));
  }, [tutorQuery, tutors]);
  const selectedTutor = tutors.find((tutor) => tutor._id === assignmentForm.tutorId);
  const compatibleModes = selectedTutor ? selectedTutor.teachingModes.map((mode) => tutorModeToTuitionMode[mode]).filter(Boolean) : tuitionModes;
  const replacementTutors = tutors.filter((tutor) => tutor._id !== activeAssignment?.tutorId?._id);
  const replacementTutor = replacementTutors.find((tutor) => tutor._id === reassignForm.tutorId);
  const replacementModes = replacementTutor ? replacementTutor.teachingModes.map((mode) => tutorModeToTuitionMode[mode]).filter(Boolean) : tuitionModes;
  const updateAssignment = (name, value) => setAssignmentForm((current) => ({ ...current, [name]: value }));
  const updateStatus = (name, value) => setStatusForm((current) => ({ ...current, [name]: value }));
  const selectTutor = (tutorId) => {
    const tutor = tutors.find((item) => item._id === tutorId);
    const offeredModes = tutor ? tutor.teachingModes.map((mode) => tutorModeToTuitionMode[mode]).filter(Boolean) : tuitionModes;
    setAssignmentForm((current) => ({ ...current, tutorId, tuitionMode: offeredModes.includes(current.tuitionMode) ? current.tuitionMode : offeredModes[0] || current.tuitionMode }));
  };
  const startReassignment = () => {
    setReassignForm(reassignmentDefaults(activeAssignment));
    setMessage({ type: "", text: "" });
    setReassignOpen(true);
  };
  const updateReassignment = (name, value) => setReassignForm((current) => ({ ...current, [name]: value }));
  const selectWorkflowStatus = (value) => {
    if (value === "teacher_assigned" && !activeAssignment) {
      setAssignmentFocused(true);
      window.requestAnimationFrame(() => {
        assignmentSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        tutorSearchRef.current?.focus({ preventScroll: true });
      });
      return;
    }
    if (value === "tutor_assignment") {
      onClose();
      navigate(`/admin/assignments?studentId=${studentId}`);
      return;
    }
    updateStatus("status", value);
  };
  const selectReplacementTutor = (tutorId) => {
    const tutor = replacementTutors.find((item) => item._id === tutorId);
    const offeredModes = tutor ? tutor.teachingModes.map((mode) => tutorModeToTuitionMode[mode]).filter(Boolean) : tuitionModes;
    setReassignForm((current) => ({ ...current, tutorId, tuitionMode: offeredModes.includes(current.tuitionMode) ? current.tuitionMode : offeredModes[0] || current.tuitionMode }));
  };

  return <AdminDrawer open={Boolean(studentId)} onClose={onClose} title="Student profile" description="Enquiry details, status management and tutor assignment.">
    {!currentProfile && message.type !== "error" && <div className="grid min-h-64 place-items-center text-sm text-slate-500">Loading student profile…</div>}

    {currentProfile && <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-xl font-bold text-slate-950">{profile.student.fullName}</h3><p className="mt-1 text-sm text-slate-500">Guardian: {profile.student.guardianName}</p><p className="text-sm text-slate-500">School: {profile.student.schoolName}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">{statusLabel(studentStatuses, profile.student.status)}</span></div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2"><Detail label="Contact" value={profile.student.contactNumber} /><Detail label="Email" value={profile.student.email} /><Detail label="Study" value={`${profile.student.educationBoard} · ${profile.student.classGrade}`} /><Detail label="School" value={profile.student.schoolName} /><Detail label="Subjects" value={profile.student.subjectSelection === "all" ? "All subjects" : profile.student.subjects.join(", ")} /><Detail label="Preference" value={`${profile.student.tuitionMode}${profile.student.preferredBatchTime ? ` · ${profile.student.preferredBatchTime}` : ""}`} />{profile.student.requestedTutorName && <Detail label="Requested tutor" value={profile.student.requestedTutorName} />}<Detail label="Street / house" value={profile.student.addressLine} /><Detail label="Locality / area" value={profile.student.locality} /><Detail label="City" value={profile.student.city} /><Detail label="State" value={profile.student.state} /><Detail label="Pincode" value={profile.student.pincode} /><Detail label="Lead source" value={titleCase(profile.student.leadSource)} /></dl>
        {profile.student.internalNotes && <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600"><strong className="text-slate-800">Internal notes:</strong><div className="mt-1 whitespace-pre-wrap">{profile.student.internalNotes}</div></div>}
      </section>

      <PortalAccessCard role="student" profileId={profile.student._id} />

      <form ref={statusSectionRef} onSubmit={saveStatus} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <h3 className="font-semibold text-slate-900">Update enquiry status</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Status<Select className={inputClass} value={statusForm.status} onChange={(event) => selectWorkflowStatus(event.target.value)}><option value="tutor_assignment">Tutor Assignment</option>{studentStatuses.map(([value, label]) => <option key={value} value={value} disabled={!activeAssignment && assignmentRequiredStatuses.has(value) && value !== "teacher_assigned"}>{label}{!activeAssignment && value === "teacher_assigned" ? " — open assignment form" : !activeAssignment && assignmentRequiredStatuses.has(value) ? " — assign tutor first" : ""}</option>)}</Select>{!activeAssignment && assignmentRequiredStatuses.has(statusForm.status) && <span className="mt-1 block text-xs font-normal text-amber-700">Complete Tutor assignment below to use this status.</span>}</label>
          <label className="text-sm font-medium text-slate-700">Next follow-up<input className={inputClass} type="datetime-local" value={statusForm.nextFollowUpAt} onChange={(event) => updateStatus("nextFollowUpAt", event.target.value)} /></label>
          {statusForm.status === "demo_scheduled" && activeAssignment && <label className="text-sm font-medium text-slate-700 sm:col-span-2">Demo date and time <span className="text-red-500">*</span><input className={inputClass} type="datetime-local" min={new Date().toISOString().slice(0, 16)} value={statusForm.demoScheduledAt} onChange={(event) => updateStatus("demoScheduledAt", event.target.value)} required /></label>}
          {statusForm.status === "tuition_started" && activeAssignment && <CommercialFields form={statusForm} update={updateStatus} />}
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">Update note<textarea className={inputClass} rows="2" value={statusForm.note} onChange={(event) => updateStatus("note", event.target.value)} placeholder="Required when closing or marking not interested" /></label>
        </div>
        <button disabled={saving || (!activeAssignment && assignmentRequiredStatuses.has(statusForm.status))} className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto">{saving ? "Saving..." : "Save status"}</button>
      </form>

      <section ref={assignmentSectionRef} tabIndex={-1} className={`tutor-assignment-panel min-w-0 scroll-mt-4 rounded-xl border bg-white p-3 outline-none transition duration-500 sm:p-5 ${assignmentFocused ? "border-indigo-500 ring-4 ring-indigo-100" : "border-slate-200"}`}>
        <h3 className="font-semibold text-slate-900">Tutor assignment</h3>
        {activeAssignment ? <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-xs font-semibold uppercase text-indigo-500">Active assignment</div><div className="mt-1 font-semibold text-slate-900">{activeAssignment.tutorId?.fullName || "Tutor unavailable"}</div><div className="mt-1 text-sm text-slate-600">{titleCase(activeAssignment.status)} · {activeAssignment.tuitionMode}</div></div><button type="button" onClick={startReassignment} disabled={saving || !replacementTutors.length} className="w-full shrink-0 rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">Change tutor</button></div>
            {activeAssignment.demoScheduledAt && <div className="mt-1 text-sm text-slate-600">Demo: {new Date(activeAssignment.demoScheduledAt).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</div>}
            {activeAssignment.effectiveFrom && <div className="mt-1 text-xs text-slate-500">Current tutor effective from: {new Date(activeAssignment.effectiveFrom).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}</div>}
            {activeAssignment.tuitionStartedAt && <div className="mt-3 grid gap-3 rounded-lg bg-white/70 p-3 sm:grid-cols-2"><Detail label="Started on" value={new Date(activeAssignment.tuitionStartedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })} /><Detail label="Parent / student fee" value={`${currency(activeAssignment.agreedFee)} / ${activeAssignment.feeCycle || "monthly"}`} /><Detail label="Tutor payout" value={`${currency(activeAssignment.tutorFee)} / ${activeAssignment.feeCycle || "monthly"}`} /><Detail label="Tutor commission" value={activeAssignment.tutorCommission == null ? "Not recorded" : `${currency(activeAssignment.tutorCommission)} · ${titleCase(activeAssignment.commissionCycle || "one_time")}`} /></div>}
            <div className="mt-3"><AssignmentFeeBreakdown finance={activeAssignment} showMargin /></div>
            {activeAssignment.commissionNotes && <p className="mt-2 text-xs text-slate-500">Commission note: {activeAssignment.commissionNotes}</p>}
            {!replacementTutors.length && <p className="mt-3 text-xs text-amber-700">No other verified and available tutor is currently eligible.</p>}
          </div>

          {reassignOpen && <form onSubmit={reassignTutor} className="grid min-w-0 grid-cols-1 gap-4 rounded-lg border border-violet-200 bg-violet-50/50 p-3 sm:grid-cols-2 sm:p-4">
            <div className="sm:col-span-2"><h4 className="font-semibold text-slate-900">Change assigned tutor</h4><p className="mt-1 text-xs text-slate-500">Old assignment will remain in history as Reassigned. A new active assignment will be created.</p></div>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">New verified tutor <span className="text-red-500">*</span><Select className={inputClass} value={reassignForm.tutorId} onChange={(event) => selectReplacementTutor(event.target.value)} required><option value="">Select new tutor</option>{replacementTutors.map((tutor) => <option key={tutor._id} value={tutor._id}>{tutor.fullName} · {tutor.subjects.join(", ")} · {tutor.preferredLocations.join(", ")} · {tutor.teachingModes.join(", ")}</option>)}</Select>{replacementTutor && <span className="mt-1 block text-xs font-normal text-emerald-700">Compatible modes: {replacementModes.join(", ")}.</span>}</label>
            <label className="text-sm font-medium text-slate-700">New tuition mode <span className="text-red-500">*</span><Select className={inputClass} value={reassignForm.tuitionMode} onChange={(event) => updateReassignment("tuitionMode", event.target.value)} required>{tuitionModes.map((mode) => <option key={mode} disabled={Boolean(replacementTutor) && !replacementModes.includes(mode)}>{mode}{replacementTutor && !replacementModes.includes(mode) ? " — not offered" : ""}</option>)}</Select></label>
            <label className="text-sm font-medium text-slate-700">Change effective date <span className="text-red-500">*</span><input className={inputClass} type="date" max={todayValue()} value={reassignForm.effectiveFrom} onChange={(event) => updateReassignment("effectiveFrom", event.target.value)} required /></label>
            {activeAssignment.status === "tuition_started" && <CommercialFields form={reassignForm} update={updateReassignment} showStartDate={false} />}
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">Reason for tutor change <span className="text-red-500">*</span><textarea className={inputClass} rows="2" minLength="3" maxLength="500" value={reassignForm.reason} onChange={(event) => updateReassignment("reason", event.target.value)} placeholder="e.g. Tutor unavailable or parent requested replacement" required /></label>
            <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => setReassignOpen(false)} disabled={saving} aria-label="Close" title="Close" className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">✕</button><button disabled={saving || !reassignForm.tutorId} className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Changing tutor..." : "Confirm tutor change"}</button></div>
          </form>}
        </div> : <form onSubmit={assignTutor} className="mt-4 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
          {closedStatuses.has(profile.student.status) && <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:col-span-2">This enquiry is {titleCase(profile.student.status)}. Assigning a tutor will automatically reopen it and record the change in history.</div>}
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">Search tutors<span className="mt-1 block text-xs font-normal leading-5 text-slate-500">Search verified home-tuition teachers by name, unique ID or mobile number.</span><span className="relative mt-2 block"><svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg><input ref={tutorSearchRef} type="search" value={tutorQuery} onChange={(event) => setTutorQuery(event.target.value)} placeholder="Teacher name, unique ID or mobile number" className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></span><span className="mt-1.5 block text-xs font-normal text-slate-500">{filteredTutors.length} matching tutor{filteredTutors.length === 1 ? "" : "s"}</span></label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">Verified and available tutor<Select className={inputClass} value={assignmentForm.tutorId} onChange={(event) => { setAssignmentFocused(false); selectTutor(event.target.value); }} required><option value="">{filteredTutors.length ? "Select tutor" : "No matching tutors"}</option>{filteredTutors.map((tutor) => <option key={tutor._id} value={tutor._id}>{tutor.fullName} · ID {String(tutor._id).slice(-8).toUpperCase()} · {tutor.mobileNumber} · {tutor.subjects.join(", ")} · {tutor.preferredLocations.join(", ")}</option>)}</Select>{selectedTutor && <span className="mt-1 block text-xs font-normal text-emerald-700">Compatible mode selected automatically: {compatibleModes.join(", ")}.</span>}{!tutors.length && <span className="mt-1 block text-xs text-amber-700">No verified and available tutors found. Verify a tutor profile first.</span>}{tutors.length > 0 && !filteredTutors.length && <span className="mt-1 block text-xs font-normal text-amber-700">No tutor matches this search. Try another name, ID or mobile number.</span>}</label>
          <label className="text-sm font-medium text-slate-700">Assignment stage<Select className={inputClass} value={assignmentForm.assignmentStatus} onChange={(event) => updateAssignment("assignmentStatus", event.target.value)}><option value="tutor_assigned">Teacher Assigned</option><option value="demo_scheduled">Demo Scheduled</option><option value="tuition_started">Tuition Started</option></Select></label>
          <label className="text-sm font-medium text-slate-700">Tuition mode<Select className={inputClass} value={assignmentForm.tuitionMode} onChange={(event) => updateAssignment("tuitionMode", event.target.value)}>{tuitionModes.map((mode) => <option key={mode} disabled={Boolean(selectedTutor) && !compatibleModes.includes(mode)}>{mode}{selectedTutor && !compatibleModes.includes(mode) ? " — not offered" : ""}</option>)}</Select></label>
          {assignmentForm.assignmentStatus === "demo_scheduled" && <label className="text-sm font-medium text-slate-700 sm:col-span-2">Demo date <span className="text-red-500">*</span><input className={inputClass} type="datetime-local" min={new Date().toISOString().slice(0, 16)} value={assignmentForm.demoScheduledAt} onChange={(event) => updateAssignment("demoScheduledAt", event.target.value)} required /></label>}
          {assignmentForm.assignmentStatus === "tuition_started" && <CommercialFields form={assignmentForm} update={updateAssignment} />}
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">Assignment note<textarea className={inputClass} rows="2" value={assignmentForm.notes} onChange={(event) => updateAssignment("notes", event.target.value)} /></label>
          <div className="sm:col-span-2"><button disabled={saving || !tutors.length} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:w-auto">{saving ? "Assigning..." : closedStatuses.has(profile.student.status) ? "Reopen and assign tutor" : "Assign tutor"}</button></div>
        </form>}
      </section>

      <StatusHistory items={profile.student.statusHistory} formatStatus={titleCase} getLabel={(item) => item.from && item.from === item.to ? "Tutor assignment updated" : `${item.from ? `${titleCase(item.from)} → ` : ""}${titleCase(item.to)}`} />
    </div>}

  </AdminDrawer>;
};

export default StudentProfileDrawer;
