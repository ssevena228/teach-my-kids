import TutorSuspensionGuidance from "./TutorSuspensionGuidance.jsx";
import { useEffect, useState } from "react";
import Select from "../../../../components/ui/Select.jsx";
import { getApiError } from "../../../../services/api.js";
import { getTutor, updateTutorStatus } from "../../api.js";
import { availabilityStatuses, verificationStatuses } from "../../constants.js";
import { statusLabel } from "../../../../utils/options.js";
import AdminDrawer from "../../../../components/admin/AdminDrawer.jsx";
import Detail from "../../../../components/admin/profile/ProfileDetail.jsx";
import StatusHistory from "../../../../components/admin/profile/StatusHistory.jsx";
import PortalAccessCard from "../../../portal/components/admin/PortalAccessCard.jsx";

const inputClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const titleCase = (value) => String(value || "").replaceAll(":", " · ").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const currency = (value) => value == null ? "Not recorded" : `₹${Number(value).toLocaleString("en-IN")}`;

const TeacherProfileDrawer = ({ tutorId, suspensionRequested = false, requestedVerificationStatus = "suspended", onClose, onUpdated, onViewResume, onDownloadResume }) => {
  const [profile, setProfile] = useState(null);
  const [version, setVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [form, setForm] = useState({ verificationStatus: "pending_review", availabilityStatus: "available", note: "" });

  useEffect(() => {
    if (!tutorId) return undefined;
    const controller = new AbortController();
    getTutor(tutorId, { signal: controller.signal }).then(({ data }) => {
      setProfile(data);
      // The requested status only prefills the drawer before its first successful save.
      setForm({ verificationStatus: suspensionRequested && version === 0 ? requestedVerificationStatus : data.tutor.verificationStatus || "pending_review", availabilityStatus: data.tutor.availabilityStatus || "available", note: "" });
    }).catch((error) => {
      if (error.code !== "ERR_CANCELED") setMessage({ type: "error", text: getApiError(error, "Unable to load tutor profile.") });
    });
    return () => controller.abort();
  }, [tutorId, version, suspensionRequested, requestedVerificationStatus]);

  const save = async (event) => {
    event.preventDefault(); setSaving(true); setMessage({ type: "", text: "" });
    try {
      const { data } = await updateTutorStatus(tutorId, form);
      setMessage({ type: "success", text: data.message }); setVersion((value) => value + 1); onUpdated();
    } catch (error) { setMessage({ type: "error", text: getApiError(error, "Unable to update tutor status.") }); }
    finally { setSaving(false); }
  };

  const currentProfile = profile?.tutor?._id === tutorId ? profile : null;

  return <AdminDrawer open={Boolean(tutorId)} onClose={onClose} title="Tutor profile" description="Verification, availability, assigned students, fees and commission.">
    {!currentProfile && message.type !== "error" && <div className="grid min-h-64 place-items-center text-sm text-slate-500">Loading tutor profile…</div>}
    {!currentProfile && message.type === "error" && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{message.text}</div>}
    {currentProfile && <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="text-xl font-bold text-slate-950">{profile.tutor.fullName}</h3><p className="mt-1 text-sm text-slate-500">{profile.tutor.highestQualification} · {profile.tutor.teachingExperience} years experience</p></div>
          <div className="flex flex-wrap gap-2"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${profile.tutor.verificationStatus === "verified" ? "admin-status-success" : "bg-amber-50 text-amber-700"}`}>{statusLabel(verificationStatuses, profile.tutor.verificationStatus || "pending_review")}</span><span className={`rounded-full px-3 py-1 text-xs font-semibold ${profile.tutor.availabilityStatus === "available" ? "admin-status-success" : "border border-amber-200 bg-amber-50 text-amber-800"}`}>{statusLabel(availabilityStatuses, profile.tutor.availabilityStatus || "available")}</span></div>
        </div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2"><Detail label="Contact" value={profile.tutor.mobileNumber} /><Detail label="Email" value={profile.tutor.email} /><Detail label="Subjects" value={profile.tutor.subjects.join(", ")} /><Detail label="Classes" value={profile.tutor.classesHandled.join(", ")} /><Detail label="Teaching modes" value={profile.tutor.teachingModes.join(", ")} /><Detail label="Preferred locations" value={profile.tutor.preferredLocations.join(", ")} /><Detail label="Expected fee" value={profile.tutor.expectedFee != null ? `₹${profile.tutor.expectedFee}/${profile.tutor.expectedFeeCycle === "monthly" ? "month" : "hour"}${profile.tutor.feeNegotiable ? " · Negotiable" : ""}` : "Negotiable / not set"} /><Detail label="House / street" value={profile.tutor.currentAddress} /><Detail label="Locality / area" value={profile.tutor.addressLocality} /><Detail label="City" value={profile.tutor.addressCity} /><Detail label="State" value={profile.tutor.addressState} /><Detail label="Pincode" value={profile.tutor.addressPincode} /><Detail label="Contact checked" value={profile.tutor.mobileVerified ? "Yes" : "Not yet"} /></dl>
        <div className="mt-4">{profile.tutor.resume?.originalName ? <><div className="flex flex-wrap gap-2"><button type="button" onClick={() => onViewResume(profile.tutor)} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700">View resume</button><button type="button" onClick={() => onDownloadResume(profile.tutor)} className="rounded-lg border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50">Download resume</button></div><p className="mt-2 break-all text-xs text-slate-500">{profile.tutor.resume.originalName}</p></> : <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">Resume pending</span>}</div>
        {profile.tutor.internalNotes && <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600"><strong className="text-slate-800">Internal notes:</strong><div className="mt-1 whitespace-pre-wrap">{profile.tutor.internalNotes}</div></div>}
      </section>

      <PortalAccessCard role="teacher" profileId={profile.tutor._id} eligible={profile.tutor.verificationStatus === "verified"} />

      <form onSubmit={save} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <h3 className="font-semibold text-slate-900">Update tutor status</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700">Verification<Select className={inputClass} value={form.verificationStatus} onChange={(event) => setForm((current) => ({ ...current, verificationStatus: event.target.value }))}>{verificationStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></label><label className="text-sm font-medium text-slate-700">Availability<Select className={inputClass} value={form.availabilityStatus} onChange={(event) => setForm((current) => ({ ...current, availabilityStatus: event.target.value }))}>{availabilityStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></label><label className="text-sm font-medium text-slate-700 sm:col-span-2">Update note<textarea className={inputClass} rows="2" value={form.note} onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))} placeholder="Required when rejecting, suspending or marking inactive" /></label></div>
        {!["verified", "rejected"].includes(form.verificationStatus) && <div className="mt-4"><TutorSuspensionGuidance tutorId={tutorId} /></div>}
        <button disabled={saving} className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto">Save tutor status</button>
      </form>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-900">Assigned students</h3><p className="mt-1 text-xs text-slate-500">Student fee and tutor commission are maintained separately for every assignment.</p></div><span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{profile.assignments.length}</span></div>
        <div className="mt-4 space-y-3">{profile.assignments.map((assignment) => <div key={assignment._id} className="rounded-lg border border-slate-200 p-3 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><div className="font-semibold text-slate-900">{assignment.studentEnquiryId?.fullName || "Student unavailable"}</div><div className="mt-1 text-sm text-slate-500">{assignment.studentEnquiryId ? `${assignment.studentEnquiryId.educationBoard} · ${assignment.studentEnquiryId.classGrade}` : ""}</div></div><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{titleCase(assignment.status)}</span></div>
          <div className="mt-2 text-sm text-slate-600">{assignment.tuitionMode}{assignment.subjects.length ? ` · ${assignment.subjects.join(", ")}` : " · All subjects"}</div>
          {assignment.demoScheduledAt && <div className="mt-1 text-xs text-slate-500">Demo: {new Date(assignment.demoScheduledAt).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</div>}
          {assignment.tuitionStartedAt && <div className="mt-1 text-xs text-slate-500">Tuition started: {new Date(assignment.tuitionStartedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}</div>}
          {assignment.effectiveFrom && <div className="mt-1 text-xs text-slate-500">Assignment effective: {new Date(assignment.effectiveFrom).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}</div>}
          {assignment.endedAt && <div className="mt-1 text-xs text-slate-500">Ended: {new Date(assignment.endedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}</div>}
          <dl className="mt-3 grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-3"><Detail label="Parent / student fee" value={assignment.agreedFee == null ? "Not recorded" : `${currency(assignment.agreedFee)} / ${assignment.feeCycle || "monthly"}`} /><Detail label="Tutor payout" value={assignment.tutorFee == null ? "Not recorded" : `${currency(assignment.tutorFee)} / ${assignment.feeCycle || "monthly"}`} /><Detail label="Commission from tutor" value={assignment.tutorCommission == null ? "Not recorded" : `${currency(assignment.tutorCommission)} · ${titleCase(assignment.commissionCycle || "one_time")}`} /></dl>
          {assignment.commissionNotes && <p className="mt-2 text-xs text-slate-500">Commission note: {assignment.commissionNotes}</p>}
          {assignment.endReason && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Change reason: {assignment.endReason}</p>}
        </div>)}{!profile.assignments.length && <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">No students assigned yet.</p>}</div>
      </section>

      <StatusHistory items={profile.tutor.statusHistory} formatStatus={titleCase} />
    </div>}
    {message.text && <div role="status" className={`fixed bottom-5 left-3 right-3 z-[60] rounded-lg px-4 py-3 text-sm shadow-xl sm:left-auto sm:right-5 sm:max-w-sm ${message.type === "success" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"}`}>{message.text}</div>}
  </AdminDrawer>;
};

export default TeacherProfileDrawer;
