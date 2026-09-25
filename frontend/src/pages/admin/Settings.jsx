import { useEffect, useState } from "react";
import AdminActionButton from "../../components/admin/AdminActionButton.jsx";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../app/hooks.js";
import { getApiError } from "../../services/api.js";
import { changePassword } from "../../features/auth/api.js";
import { getSiteSettings, updateSiteSettings } from "../../features/site-settings/api.js";
import { logoutAdmin } from "../../features/auth/authSlice.js";
import FeaturedProfilesManager from "../../features/featured-profiles/components/admin/FeaturedProfilesManager.jsx";
import CareerVacanciesManager from "../../features/careers/components/admin/CareerVacanciesManager.jsx";
import HomepageManager from "../../features/homepage/components/admin/HomepageManager.jsx";

const Settings = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [visibleFields, setVisibleFields] = useState({});
  const [contact, setContact] = useState(null);
  const [editingContact, setEditingContact] = useState(false);
  const [contactStatus, setContactStatus] = useState({ type: "", message: "" });
  const [savingContact, setSavingContact] = useState(false);

  useEffect(() => {
    getSiteSettings()
      .then(({ data }) => setContact(data.settings))
      .catch((error) => setContactStatus({ type: "error", message: getApiError(error, "Unable to load contact settings.") }));
  }, []);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setStatus({ type: "", message: "" });
  };

  const toggleVisibility = (name) => {
    setVisibleFields((current) => ({ ...current, [name]: !current[name] }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus({ type: "", message: "" });

    try {
      const { data } = await changePassword(form);
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setEditingPassword(false);
      setPasswordUpdated(true);
      setStatus({ type: "success", message: data.message });
    } catch (error) {
      setStatus({
        type: "error",
        message: getApiError(error, "Unable to change password."),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancelPasswordEdit = () => {
    setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setVisibleFields({});
    setStatus({ type: "", message: "" });
    setEditingPassword(false);
  };

  const continueWithSession = () => setPasswordUpdated(false);

  const loginAgain = async () => {
    setPasswordUpdated(false);
    await dispatch(logoutAdmin());
    navigate("/login", { replace: true, state: { from: { pathname: "/admin/settings" } } });
  };

  const saveContact = async (event) => {
    event.preventDefault();
    setSavingContact(true);
    setContactStatus({ type: "", message: "" });
    try {
      const { data } = await updateSiteSettings(contact);
      setContact(data.settings);
      setEditingContact(false);
      setContactStatus({ type: "success", message: data.message });
    } catch (error) {
      setContactStatus({ type: "error", message: getApiError(error, "Unable to update contact information.") });
    } finally {
      setSavingContact(false);
    }
  };

  const cancelContactEdit = async () => {
    setContactStatus({ type: "", message: "" });
    try {
      const { data } = await getSiteSettings();
      setContact(data.settings);
      setEditingContact(false);
    } catch (error) {
      setContactStatus({ type: "error", message: getApiError(error, "Unable to reload contact settings.") });
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
    <section className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6">
      <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Settings</h1>
      <p className="mt-2 text-xs text-slate-600 sm:text-sm">Manage your administrator account.</p>

      <div className="mt-6 flex max-w-xl flex-col items-stretch justify-between gap-3 sm:mt-8 sm:flex-row sm:items-start sm:gap-4"><h2 className="text-lg font-semibold text-slate-900">Change password</h2>{!editingPassword && <AdminActionButton action="edit" label="Edit password" onClick={() => { setStatus({ type: "", message: "" }); setEditingPassword(true); }} />}</div>

      {editingPassword && <form onSubmit={handleSubmit} className="mt-4 max-w-xl space-y-4 sm:mt-5 sm:space-y-5">

        {[
          ["currentPassword", "Current password"],
          ["newPassword", "New password"],
          ["confirmPassword", "Confirm new password"],
        ].map(([name, label]) => (
          <label key={name} className="block text-xs sm:text-sm font-medium text-slate-700">
            {label}
            <span className="relative mt-2 block">
              <input
                name={name}
                type={visibleFields[name] ? "text" : "password"}
                value={form[name]}
                onChange={handleChange}
                minLength={name !== "currentPassword" ? 8 : undefined}
                required
                autoComplete={name === "currentPassword" ? "current-password" : "new-password"}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-16 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="button"
                onClick={() => toggleVisibility(name)}
                aria-label={`${visibleFields[name] ? "Hide" : "Show"} ${label.toLowerCase()}`}
                className="absolute inset-y-0 right-3 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                {visibleFields[name] ? "Hide" : "Show"}
              </button>
            </span>
          </label>
        ))}

        {status.message && (
          <p className={status.type === "success" ? "text-xs sm:text-sm text-emerald-600" : "text-xs sm:text-sm text-red-600"}>
            {status.message}
          </p>
        )}

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:gap-3"><button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? "Updating..." : "Update password"}</button><button type="button" onClick={cancelPasswordEdit} disabled={isSubmitting} className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Cancel</button></div>
      </form>}

      {!editingPassword && !passwordUpdated && <p className="mt-4 text-xs sm:text-sm text-slate-600">Your password is protected. Select edit when you need to change it.</p>}

      {passwordUpdated && <div role="dialog" aria-modal="true" aria-labelledby="password-updated-title" className="mt-5 max-w-xl rounded-xl border border-emerald-200 bg-emerald-50 p-4"><h3 id="password-updated-title" className="font-semibold text-emerald-900">Password updated successfully</h3><p className="mt-1 text-xs sm:text-sm text-emerald-800">Your current admin session is still active. Would you like to continue or sign in again?</p><div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={continueWithSession} className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-white hover:bg-emerald-700">Continue login</button><button type="button" onClick={loginAgain} className="w-full rounded-lg border border-emerald-300 bg-white px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-emerald-800 hover:bg-emerald-100">Log in again</button></div></div>}
    </section>

    <section className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6">
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-start sm:gap-4"><div className="min-w-0"><h2 className="text-lg font-bold text-slate-900 sm:text-xl">Public contact panel</h2><p className="mt-2 text-xs sm:text-sm text-slate-600">These details appear live on the Contact page.</p></div>{contact && !editingContact && <AdminActionButton action="edit" label="Edit contact details" onClick={() => { setContactStatus({ type: "", message: "" }); setEditingContact(true); }} />}</div>
      {!contact ? <p className="mt-5 text-xs sm:text-sm text-slate-500">Loading contact settings...</p> : (
        editingContact ? <form onSubmit={saveContact} className="mt-5 grid min-w-0 max-w-4xl gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-5">
          {[
            ["brandName", "Brand name"], ["supportHeading", "Support heading"],
            ["phone", "Call number"], ["whatsapp", "WhatsApp number"],
            ["email", "Email address"], ["location", "Location"],
            ["averageResponse", "Average response text"],
          ].map(([name, label]) => <label key={name} className="block text-xs sm:text-sm font-medium text-slate-700">{label}<input name={name} type={name === "email" ? "email" : "text"} value={contact[name] || ""} onChange={(event) => setContact((current) => ({ ...current, [name]: event.target.value }))} required className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>)}
          <label className="block text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">Support message<textarea value={contact.supportText || ""} onChange={(event) => setContact((current) => ({ ...current, supportText: event.target.value }))} required rows="3" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
          {(contact.responseHours || []).map((row, index) => <div key={index} className="grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-600">Day label<input value={row.label} onChange={(event) => setContact((current) => ({ ...current, responseHours: current.responseHours.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm" /></label><label className="text-xs font-medium text-slate-600">Hours<input value={row.hours} onChange={(event) => setContact((current) => ({ ...current, responseHours: current.responseHours.map((item, itemIndex) => itemIndex === index ? { ...item, hours: event.target.value } : item) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm" /></label></div>)}
          {["facebook", "instagram", "youtube"].map((network) => <label key={network} className="block text-xs sm:text-sm font-medium capitalize text-slate-700">{network} link (optional)<input type="url" placeholder="https://" value={contact.socialLinks?.[network] || ""} onChange={(e) => setContact((current) => ({ ...current, socialLinks: { ...current.socialLinks, [network]: e.target.value } }))} className="gw-input text-xs sm:text-sm" /></label>)}
          {contactStatus.message && <p className={`text-xs sm:text-sm sm:col-span-2 ${contactStatus.type === "success" ? "text-emerald-600" : "text-red-600"}`}>{contactStatus.message}</p>}
          <div className="flex flex-wrap gap-3 sm:col-span-2"><button type="submit" disabled={savingContact} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{savingContact ? "Saving..." : "Save contact information"}</button><button type="button" onClick={cancelContactEdit} disabled={savingContact} className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Cancel</button></div>
        </form> : <div className="mt-6 grid max-w-4xl gap-4 sm:grid-cols-2"><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Brand name</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.brandName}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Support heading</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.supportHeading}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Call number</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.phone}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">WhatsApp number</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.whatsapp}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Email address</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.email}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Location</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.location}</dd></div><div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Support message</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.supportText}</dd></div><div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Response hours</dt><dd className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-xs sm:text-sm text-slate-800">{(contact.responseHours || []).map((row, index) => <span key={index}>{row.label}: {row.hours}</span>)}</dd></div></div>
      )}
    </section>

    <HomepageManager />
    <FeaturedProfilesManager />
    <CareerVacanciesManager />
    </div>
  );
};

export default Settings;
