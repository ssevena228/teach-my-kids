import ToastMessage from "../../components/ui/toast/ToastMessage.jsx";
import useToastMessage from "../../components/ui/toast/useToastMessage.js";
import { useEffect, useRef, useState } from "react";
import useInlineEditorFocus from "../../components/admin/useInlineEditorFocus.js";
import AdminActionButton from "../../components/admin/AdminActionButton.jsx";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../app/hooks.js";
import { getApiError } from "../../services/api.js";
import { changePassword } from "../../features/auth/api.js";
import { deleteSiteLogo, getSiteSettings, updateSiteLogo, updateSiteSettings } from "../../features/site-settings/api.js";
import { logoutAdmin } from "../../features/auth/authSlice.js";
import FeaturedProfilesManager from "../../features/featured-profiles/components/admin/FeaturedProfilesManager.jsx";
import CareerVacanciesManager from "../../features/careers/components/admin/CareerVacanciesManager.jsx";
import HomepageManager from "../../features/homepage/components/admin/HomepageManager.jsx";
import { imageUrl } from "../../utils/media.js";
import { disconnectDrive, getDriveConnectUrl, getDriveStatus } from "../../features/drive/api.js";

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
  const [, setContactStatus] = useToastMessage({ type: "", message: "" });
  const [savingContact, setSavingContact] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [logoStatus, setLogoStatus] = useState({ type: "", message: "" });
  const [savingLogo, setSavingLogo] = useState(false);
  const logoInputRef = useRef(null);
  const [savingNavbarName, setSavingNavbarName] = useState(false);
  const [navbarNameStatus, setNavbarNameStatus] = useState({ type: "", message: "" });
  const passwordFocus = useInlineEditorFocus(editingPassword, "password", !isSubmitting);
  const contactFocus = useInlineEditorFocus(editingContact, "contact", !savingContact);
  const [drive, setDrive] = useState({ loading: true, configured: false, connected: false, email: "", message: "", type: "" });

  useEffect(() => {
    getSiteSettings({ force: true })
      .then(({ data }) => setContact(data.settings))
      .catch((error) => setContactStatus({ type: "error", message: getApiError(error, "Unable to load contact settings.") }));
  }, [setContactStatus]);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const callbackState = query.get("drive");
    const callbackMessage = query.get("message");
    getDriveStatus()
      .then(({ data }) => setDrive({ loading: false, configured: data.configured, connected: data.connected, email: data.email, message: callbackState === "connected" ? "Google Drive connected successfully." : callbackState === "error" ? callbackMessage || "Unable to connect Google Drive." : "", type: callbackState === "connected" ? "success" : callbackState === "error" ? "error" : "" }))
      .catch((error) => setDrive((current) => ({ ...current, loading: false, type: "error", message: getApiError(error, "Unable to load Google Drive status.") })));
    if (callbackState) window.history.replaceState({}, "", window.location.pathname);
  }, []);

  const connectGoogleDrive = async () => {
    setDrive((current) => ({ ...current, message: "", type: "", loading: true }));
    try {
      const { data } = await getDriveConnectUrl();
      window.location.assign(data.url);
    } catch (error) {
      setDrive((current) => ({ ...current, loading: false, type: "error", message: getApiError(error, "Unable to start Google sign-in.") }));
    }
  };

  const removeGoogleDrive = async () => {
    if (!window.confirm("Disconnect Google Drive? Existing Drive images and CVs will be unavailable until this account is reconnected. New uploads will use local storage.")) return;
    setDrive((current) => ({ ...current, loading: true, message: "", type: "" }));
    try {
      const { data } = await disconnectDrive();
      setDrive((current) => ({ ...current, loading: false, connected: false, email: "", type: "success", message: data.message }));
    } catch (error) {
      setDrive((current) => ({ ...current, loading: false, type: "error", message: getApiError(error, "Unable to disconnect Google Drive.") }));
    }
  };

  const toggleNavbarName = async () => {
    setSavingNavbarName(true);
    setNavbarNameStatus({ type: "", message: "" });
    try {
      const { data } = await updateSiteSettings({ showNavbarBrandName: !contact.showNavbarBrandName });
      setContact((current) => ({ ...current, showNavbarBrandName: data.settings.showNavbarBrandName }));
      setNavbarNameStatus({ type: "success", message: data.settings.showNavbarBrandName ? "Company name shown in navbar and footer." : "Company name hidden in navbar and footer." });
    } catch (error) {
      setNavbarNameStatus({ type: "error", message: getApiError(error, "Unable to update navbar name.") });
    } finally { setSavingNavbarName(false); }
  };

  const chooseLogo = (event) => {
    const file = event.target.files?.[0] || null;
    setLogoStatus({ type: "", message: "" });
    if (file && file.size > 5 * 1024 * 1024) {
      event.target.value = "";
      setLogoFile(null);
      setLogoPreview("");
      setLogoStatus({ type: "error", message: "Logo must be 5 MB or smaller." });
      return;
    }
    setLogoFile(file);
    if (!file) { setLogoPreview(""); return; }
    const reader = new FileReader();
    reader.addEventListener("load", () => setLogoPreview(typeof reader.result === "string" ? reader.result : ""), { once: true });
    reader.readAsDataURL(file);
  };

  const saveLogo = async () => {
    if (!logoFile) return;
    setSavingLogo(true);
    setLogoStatus({ type: "", message: "" });
    try {
      const { data } = await updateSiteLogo(logoFile);
      setContact(data.settings);
      setLogoFile(null);
      setLogoPreview("");
      if (logoInputRef.current) logoInputRef.current.value = "";
      setLogoStatus({ type: "success", message: data.message });
    } catch (error) {
      setLogoStatus({ type: "error", message: getApiError(error, "Unable to update the site logo.") });
    } finally { setSavingLogo(false); }
  };

  const removeLogo = async () => {
    if (!window.confirm("Remove the custom logo and restore the default G logo?")) return;
    setSavingLogo(true);
    setLogoStatus({ type: "", message: "" });
    try {
      const { data } = await deleteSiteLogo();
      setContact(data.settings);
      setLogoFile(null);
      setLogoPreview("");
      if (logoInputRef.current) logoInputRef.current.value = "";
      setLogoStatus({ type: "success", message: data.message });
    } catch (error) {
      setLogoStatus({ type: "error", message: getApiError(error, "Unable to remove the site logo.") });
    } finally { setSavingLogo(false); }
  };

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
      const { data } = await getSiteSettings({ force: true });
      setContact(data.settings);
      setEditingContact(false);
    } catch (error) {
      setContactStatus({ type: "error", message: getApiError(error, "Unable to reload contact settings.") });
    }
  };

  const brandNameSwitch = contact && (
    <button type="button" role="switch" aria-checked={Boolean(contact.showNavbarBrandName)} aria-label="Show brand name in navbar and footer" title="Show brand name in navbar and footer" onClick={toggleNavbarName} disabled={savingNavbarName || savingContact} className="inline-flex items-center gap-2 rounded-full px-1 py-1 text-xs font-semibold normal-case tracking-normal text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50">
      <span aria-hidden="true" className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${contact.showNavbarBrandName ? "bg-indigo-600" : "bg-slate-300"}`}><span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${contact.showNavbarBrandName ? "translate-x-6" : "translate-x-1"}`} /></span>
      {savingNavbarName ? "Saving..." : contact.showNavbarBrandName ? "On" : "Off"}
    </button>
  );

  return (
    <div className="settings-workspace space-y-4 sm:space-y-6">
    <section ref={passwordFocus.sectionRef} tabIndex={-1} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6">
      <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Settings</h1>
      <p className="mt-2 text-xs text-slate-600 sm:text-sm">Manage your administrator account.</p>

      <div className="mt-6 flex max-w-xl items-start justify-between gap-3 sm:mt-8"><h2 className="text-lg font-semibold text-slate-900">Change password</h2>{!editingPassword && <AdminActionButton compact action="edit" label="Edit password" data-focus-return="password" onClick={(event) => { passwordFocus.rememberTrigger(event); setStatus({ type: "", message: "" }); setEditingPassword(true); }} />}</div>

      {editingPassword && <form ref={passwordFocus.editorRef} onSubmit={handleSubmit} className="scroll-mt-24 mt-4 max-w-xl space-y-4 sm:mt-5 sm:space-y-5">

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

        <ToastMessage message={status.message} type={status.type} />

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:gap-3"><button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? "Updating..." : "Update password"}</button><button type="button" onClick={cancelPasswordEdit} disabled={isSubmitting} aria-label="Close" title="Close" className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">✕</button></div>
      </form>}

      {!editingPassword && !passwordUpdated && <p className="mt-4 text-xs sm:text-sm text-slate-600">Your password is protected. Select edit when you need to change it.</p>}

      {passwordUpdated && <div role="dialog" aria-modal="true" aria-labelledby="password-updated-title" className="mt-5 max-w-xl rounded-xl border border-emerald-200 bg-emerald-50 p-4"><h3 id="password-updated-title" className="font-semibold text-emerald-900">Password updated successfully</h3><p className="mt-1 text-xs sm:text-sm text-emerald-800">All previous admin sessions have ended. Sign in again with your new password.</p><div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={loginAgain} className="w-full rounded-lg border border-emerald-300 bg-white px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-emerald-800 hover:bg-emerald-100">Log in again</button></div></div>}
    </section>

    <section className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Google Drive storage</h2>
          <p className="mt-2 text-xs text-slate-600 sm:text-sm">Only an authenticated admin can connect an account. New uploads are stored in Brand name → teacher → CV / image and Brand name → student → image folders.</p>
          {drive.connected && <p className="mt-3 break-all text-sm font-semibold text-emerald-700">Connected as {drive.email}</p>}
          {!drive.loading && !drive.connected && <p className="mt-3 text-sm text-slate-600">Not connected. Uploads continue using local storage.</p>}
          {!drive.configured && !drive.loading && <p className="mt-2 text-xs text-amber-700">Google OAuth credentials must be configured on the server first.</p>}
          {drive.message && <ToastMessage message={drive.message} type={drive.type} />}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {!drive.connected ? <button type="button" onClick={connectGoogleDrive} disabled={drive.loading || !drive.configured} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm">{drive.loading ? "Checking..." : "Connect to Drive"}</button> : <>
            <button type="button" onClick={connectGoogleDrive} disabled={drive.loading} className="rounded-lg border border-indigo-200 px-4 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 sm:text-sm">Change account</button>
            <button type="button" onClick={removeGoogleDrive} disabled={drive.loading} className="rounded-lg border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 sm:text-sm">Disconnect</button>
          </>}
        </div>
      </div>
    </section>

    <section ref={contactFocus.sectionRef} tabIndex={-1} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:rounded-2xl sm:p-6">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-lg font-bold text-slate-900 sm:text-xl">Public contact panel</h2><p className="mt-2 text-xs sm:text-sm text-slate-600">Manage contact details, response hours and average response time shown on the Contact page.</p></div>{contact && !editingContact && <button type="button" data-focus-return="contact" onClick={(event) => { contactFocus.rememberTrigger(event); setContactStatus({ type: "", message: "" }); setEditingContact(true); }} className="shrink-0 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">Edit contact &amp; hours</button>}</div>
      {navbarNameStatus.message && <ToastMessage message={navbarNameStatus.message} type={navbarNameStatus.type} />}
      {contact && <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">
        <div><h3 className="text-sm font-bold text-slate-900">Site logo</h3><p className="mt-1 text-xs leading-5 text-slate-500">JPG, PNG or WEBP, maximum 5 MB. The logo scales automatically across desktop, mobile and footer layouts.</p></div>
        <div className="mt-4 grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center">
          <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-3 sm:h-28">
            {logoPreview || contact.logoUrl
              ? <img src={logoPreview || imageUrl(contact.logoUrl)} alt="Site logo preview" className="h-full w-full object-contain" />
              : <span className="grid h-14 w-14 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-xl font-black text-white shadow-lg">G</span>}
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-semibold text-slate-700">Logo image</span>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <label htmlFor="site-logo-input" className={`inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 sm:w-auto ${savingLogo ? "pointer-events-none opacity-50" : ""}`}>Choose image</label>
              <input ref={logoInputRef} id="site-logo-input" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={chooseLogo} disabled={savingLogo} className="sr-only" />
              <button type="button" onClick={saveLogo} disabled={!logoFile || savingLogo} className="min-h-10 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">{savingLogo ? "Uploading..." : "Upload logo"}</button>
              {contact.logoUrl && <button type="button" onClick={removeLogo} disabled={savingLogo} className="min-h-10 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 sm:w-auto">Remove logo</button>}
            </div>
            <p className="mt-2 break-all text-xs text-slate-500">{logoFile ? `${logoFile.name} (${(logoFile.size / 1024 / 1024).toFixed(2)} MB)` : contact.logoUrl ? "Current site logo" : "No custom logo uploaded"}</p>
            {logoStatus.message && <ToastMessage message={logoStatus.message} type={logoStatus.type} />}
          </div>
        </div>
      </div>}
      {!contact ? <p className="mt-5 text-xs sm:text-sm text-slate-500">Loading contact settings...</p> : (
        editingContact ? <form ref={contactFocus.editorRef} onSubmit={saveContact} className="scroll-mt-24 mt-5 grid min-w-0 max-w-4xl gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-5">
          {[
            ["brandName", "Brand name"], ["supportHeading", "Support heading"],
            ["phone", "Call number"], ["whatsapp", "WhatsApp number"],
            ["email", "Email address"], ["location", "Location"],
            ["averageResponse", "Average response time (optional)"],
          ].map(([name, label]) => <label key={name} className="block text-xs sm:text-sm font-medium text-slate-700">{label}{name === "brandName" && <span className="ml-3 inline-flex">{brandNameSwitch}</span>}<input name={name} type={name === "email" ? "email" : "text"} value={contact[name] || ""} onChange={(event) => setContact((current) => ({ ...current, [name]: event.target.value }))} required={name !== "averageResponse"} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>)}
          <label className="block text-xs sm:text-sm font-medium text-slate-700 sm:col-span-2">Support message<textarea value={contact.supportText || ""} onChange={(event) => setContact((current) => ({ ...current, supportText: event.target.value }))} required rows="3" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
          <div className="flex items-center justify-between gap-3 sm:col-span-2"><h3 className="text-sm font-semibold text-slate-800">Response hours</h3><button type="button" onClick={() => setContact((current) => ({ ...current, responseHours: [...(current.responseHours || []), { label: "", hours: "" }] }))} disabled={(contact.responseHours || []).length >= 14} className="rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50">Add hours</button></div>
          {!(contact.responseHours || []).length && <p className="text-xs text-slate-500 sm:col-span-2">No response hours added. Select Add hours to enter a day and time. Leave hours and average response time empty to hide this panel on the Contact page.</p>}
          {(contact.responseHours || []).map((row, index) => <div key={index} className="grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><label className="text-xs font-medium text-slate-600">Day label<input required value={row.label} onChange={(event) => setContact((current) => ({ ...current, responseHours: current.responseHours.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm" /></label><label className="text-xs font-medium text-slate-600">Hours<input required value={row.hours} onChange={(event) => setContact((current) => ({ ...current, responseHours: current.responseHours.map((item, itemIndex) => itemIndex === index ? { ...item, hours: event.target.value } : item) }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm" /></label><button type="button" onClick={() => setContact((current) => ({ ...current, responseHours: current.responseHours.filter((_, itemIndex) => itemIndex !== index) }))} className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">Remove</button></div>)}
          {["facebook", "instagram", "youtube"].map((network) => <label key={network} className="block text-xs sm:text-sm font-medium capitalize text-slate-700">{network} link (optional)<input type="url" placeholder="https://" value={contact.socialLinks?.[network] || ""} onChange={(e) => setContact((current) => ({ ...current, socialLinks: { ...current.socialLinks, [network]: e.target.value } }))} className="gw-input text-xs sm:text-sm" /></label>)}

          <div className="flex flex-wrap gap-3 sm:col-span-2"><button type="submit" disabled={savingContact} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{savingContact ? "Saving..." : "Save contact information"}</button><button type="button" onClick={cancelContactEdit} disabled={savingContact} aria-label="Close" title="Close" className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-xs sm:w-auto sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">✕</button></div>
        </form> : <div className="mt-6 grid max-w-4xl gap-4 sm:grid-cols-2"><div><dt className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Brand name {brandNameSwitch}</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.brandName}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Support heading</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.supportHeading}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Call number</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.phone}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">WhatsApp number</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.whatsapp}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Email address</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.email}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Location</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.location}</dd></div><div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Support message</dt><dd className="mt-1 break-words text-xs text-slate-800 sm:text-sm">{contact.supportText}</dd></div><div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Response hours</dt><dd className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-xs sm:text-sm text-slate-800">{(contact.responseHours || []).length ? contact.responseHours.map((row, index) => <span key={index}>{row.label}: {row.hours}</span>) : <span className="text-slate-500">Not set — select Edit contact &amp; hours to add timings.</span>}</dd></div><div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Average response time</dt><dd className="mt-1 text-xs text-slate-800 sm:text-sm">{contact.averageResponse || "Not set"}</dd></div></div>
      )}
    </section>

    <HomepageManager />
    <FeaturedProfilesManager compact />
    <CareerVacanciesManager compact />
    </div>
  );
};

export default Settings;
