import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { api, getApiError } from "../../services/api.js";
import { logoutAdmin } from "../../features/auth/authSlice.js";
import FeaturedProfilesManager from "../../components/admin/FeaturedProfilesManager.jsx";
import CareerVacanciesManager from "../../components/admin/CareerVacanciesManager.jsx";
import HomepageManager from "../../components/admin/HomepageManager.jsx";

const Settings = () => {
  const dispatch = useDispatch();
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
    api.get("/site-settings")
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
      const { data } = await api.post("/auth/change-password", form);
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
      const { data } = await api.put("/site-settings", contact);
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
      const { data } = await api.get("/site-settings");
      setContact(data.settings);
      setEditingContact(false);
    } catch (error) {
      setContactStatus({ type: "error", message: getApiError(error, "Unable to reload contact settings.") });
    }
  };

  return (
    <div className="space-y-6">
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
      <p className="mt-2 text-slate-600">Manage your administrator account.</p>

      <div className="mt-8 flex max-w-xl flex-wrap items-start justify-between gap-4"><h2 className="text-lg font-semibold text-slate-900">Change password</h2>{!editingPassword && <button type="button" onClick={() => { setStatus({ type: "", message: "" }); setEditingPassword(true); }} className="rounded-lg border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">Edit password</button>}</div>

      {editingPassword && <form onSubmit={handleSubmit} className="mt-5 max-w-xl space-y-5">

        {[
          ["currentPassword", "Current password"],
          ["newPassword", "New password"],
          ["confirmPassword", "Confirm new password"],
        ].map(([name, label]) => (
          <label key={name} className="block text-sm font-medium text-slate-700">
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
          <p className={status.type === "success" ? "text-sm text-emerald-600" : "text-sm text-red-600"}>
            {status.message}
          </p>
        )}

        <div className="flex flex-wrap gap-3"><button type="submit" disabled={isSubmitting} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? "Updating..." : "Update password"}</button><button type="button" onClick={cancelPasswordEdit} disabled={isSubmitting} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Cancel</button></div>
      </form>}

      {!editingPassword && !passwordUpdated && <p className="mt-4 text-sm text-slate-600">Your password is protected. Select edit when you need to change it.</p>}

      {passwordUpdated && <div role="dialog" aria-modal="true" aria-labelledby="password-updated-title" className="mt-5 max-w-xl rounded-xl border border-emerald-200 bg-emerald-50 p-4"><h3 id="password-updated-title" className="font-semibold text-emerald-900">Password updated successfully</h3><p className="mt-1 text-sm text-emerald-800">Your current admin session is still active. Would you like to continue or sign in again?</p><div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={continueWithSession} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Continue login</button><button type="button" onClick={loginAgain} className="rounded-lg border border-emerald-300 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100">Log in again</button></div></div>}
    </section>

    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-bold text-slate-900">Public contact panel</h2><p className="mt-2 text-sm text-slate-600">These details appear live on the Contact page.</p></div>{contact && !editingContact && <button type="button" onClick={() => { setContactStatus({ type: "", message: "" }); setEditingContact(true); }} className="rounded-lg border border-indigo-200 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">Edit contact details</button>}</div>
      {!contact ? <p className="mt-5 text-sm text-slate-500">Loading contact settings...</p> : (
        editingContact ? <form onSubmit={saveContact} className="mt-6 grid max-w-4xl gap-5 md:grid-cols-2">
          {[
            ["brandName", "Brand name"], ["supportHeading", "Support heading"],
            ["phone", "Call number"], ["whatsapp", "WhatsApp number"],
            ["email", "Email address"], ["location", "Location"],
            ["averageResponse", "Average response text"],
          ].map(([name, label]) => <label key={name} className="block text-sm font-medium text-slate-700">{label}<input name={name} type={name === "email" ? "email" : "text"} value={contact[name] || ""} onChange={(event) => setContact((current) => ({ ...current, [name]: event.target.value }))} required className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>)}
          <label className="block text-sm font-medium text-slate-700 md:col-span-2">Support message<textarea value={contact.supportText || ""} onChange={(event) => setContact((current) => ({ ...current, supportText: event.target.value }))} required rows="3" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
          {(contact.responseHours || []).map((row, index) => <div key={index} className="grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-600">Day label<input value={row.label} onChange={(event) => setContact((current) => ({ ...current, responseHours: current.responseHours.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><label className="text-xs font-medium text-slate-600">Hours<input value={row.hours} onChange={(event) => setContact((current) => ({ ...current, responseHours: current.responseHours.map((item, itemIndex) => itemIndex === index ? { ...item, hours: event.target.value } : item) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label></div>)}
          {["facebook", "instagram", "youtube"].map((network) => <label key={network} className="block text-sm font-medium capitalize text-slate-700">{network} link (optional)<input type="url" placeholder="https://" value={contact.socialLinks?.[network] || ""} onChange={(e) => setContact((current) => ({ ...current, socialLinks: { ...current.socialLinks, [network]: e.target.value } }))} className="gw-input" /></label>)}
          {contactStatus.message && <p className={`text-sm md:col-span-2 ${contactStatus.type === "success" ? "text-emerald-600" : "text-red-600"}`}>{contactStatus.message}</p>}
          <div className="flex flex-wrap gap-3 md:col-span-2"><button type="submit" disabled={savingContact} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{savingContact ? "Saving..." : "Save contact information"}</button><button type="button" onClick={cancelContactEdit} disabled={savingContact} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Cancel</button></div>
        </form> : <div className="mt-6 grid max-w-4xl gap-4 md:grid-cols-2"><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Brand name</dt><dd className="mt-1 text-sm text-slate-800">{contact.brandName}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Support heading</dt><dd className="mt-1 text-sm text-slate-800">{contact.supportHeading}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Call number</dt><dd className="mt-1 text-sm text-slate-800">{contact.phone}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">WhatsApp number</dt><dd className="mt-1 text-sm text-slate-800">{contact.whatsapp}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Email address</dt><dd className="mt-1 text-sm text-slate-800">{contact.email}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Location</dt><dd className="mt-1 text-sm text-slate-800">{contact.location}</dd></div><div className="md:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Support message</dt><dd className="mt-1 text-sm text-slate-800">{contact.supportText}</dd></div><div className="md:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Response hours</dt><dd className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-800">{(contact.responseHours || []).map((row, index) => <span key={index}>{row.label}: {row.hours}</span>)}</dd></div></div>
      )}
    </section>

    <HomepageManager />
    <FeaturedProfilesManager />
    <CareerVacanciesManager />
    </div>
  );
};

export default Settings;
