import { useState } from "react";
import Select from "../../../components/ui/Select.jsx";
import { availabilityStatuses } from "../../tutors/constants.js";
import { updateTeacherAvailability } from "../api.js";
import { getApiError } from "../../../services/api.js";

const TeacherAvailability = ({ value, onUpdated }) => {
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const inactive = value === "inactive";
  const change = async (availabilityStatus) => {
    setSaving(true); setFeedback(null);
    try {
      const { data } = await updateTeacherAvailability(availabilityStatus);
      onUpdated(data.availabilityStatus);
      setFeedback({ error: false, message: data.message });
    } catch (error) {
      setFeedback({ error: true, message: getApiError(error, "Unable to update availability. Please try again.") });
    } finally { setSaving(false); }
  };
  return <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
    <h2 className="text-lg font-bold text-slate-950">My availability</h2>
    <p className="mt-1 text-sm text-slate-500">Let our team know whether you can take new students. Your existing assignments stay in place.</p>
    <label className="mt-4 block max-w-sm text-sm font-semibold text-slate-700">Availability
      <Select value={value} disabled={saving || inactive} onChange={(event) => change(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm disabled:opacity-60">
        {availabilityStatuses.filter(([status]) => status !== "inactive" || inactive).map(([status, title]) => <option key={status} value={status}>{title}</option>)}
      </Select>
    </label>
    {inactive && <p className="mt-2 text-sm text-slate-500">Contact your administrator to restore your profile.</p>}
    {saving && <p role="status" className="mt-2 text-sm text-slate-500">Saving availability…</p>}
    {feedback && <p role={feedback.error ? "alert" : "status"} className={`mt-2 text-sm ${feedback.error ? "text-red-700" : "text-emerald-700"}`}>{feedback.message}</p>}
  </section>;
};

export default TeacherAvailability;
