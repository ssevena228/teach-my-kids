import ToastMessage from "../ui/toast/ToastMessage.jsx";
import { useState } from "react";
import ConfirmationDialog from "./ConfirmationDialog.jsx";
import { getApiError } from "../../services/api.js";

const PermanentDeleteProfileDialog = ({ profile, role, deleteRequest, onDeleted, onCancel }) => {
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const remove = async () => {
    if (confirmation !== "DELETE" || busy) return;
    setBusy(true); setError("");
    try {
      const { data } = await deleteRequest(profile._id, confirmation);
      onDeleted(data.message);
    } catch (requestError) { setError(getApiError(requestError, "Unable to permanently delete this profile.")); }
    finally { setBusy(false); }
  };
  return <ConfirmationDialog open title={`Permanently delete ${profile.fullName}?`} confirmLabel="Permanently delete" confirmDisabled={confirmation !== "DELETE"} busy={busy} onConfirm={remove} onCancel={onCancel} message={<>
    <span className="block">This permanently removes the archived profile, portal account, assignments, linked bills, payouts and history from the database. This cannot be undone.</span>
    <span className="mt-2 block">{role === "teacher" ? "Student profiles and payment receipts are kept. Payments allocated to deleted bills become student credit." : "This student's payment receipts and billing settings will also be permanently deleted. Teacher profiles are kept."}</span>
    <label className="mt-4 block font-semibold">Type DELETE to confirm<input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={busy} autoComplete="off" spellCheck={false} className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" /></label>
    {error && <ToastMessage message={error} />}
  </>} />;
};
export default PermanentDeleteProfileDialog;
