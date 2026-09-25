import { useEffect, useState } from "react";
import { getSiteSettings } from "../../../features/site-settings/api.js";

const defaultSettings = { phone: "", whatsapp: "" };
const digitsOnly = (value) => String(value || "").replace(/\D/g, "");
const whatsappNumber = (value) => {
  const digits = digitsOnly(value);
  return digits.length === 10 ? `91${digits}` : digits;
};

const PhoneIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1z" /></svg>;
const WhatsAppIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.5-5a8.5 8.5 0 1 1 16.5-4z" /><path d="M9 8.5c.5 3 2 4.5 5 5" /></svg>;

const FloatingContactActions = () => {
  const [settings, setSettings] = useState(defaultSettings);

  useEffect(() => {
    getSiteSettings().then(({ data }) => setSettings(data.settings || defaultSettings)).catch(() => {});
  }, []);

  const phone = digitsOnly(settings.phone);
  const whatsapp = whatsappNumber(settings.whatsapp);
  return <div className="fixed bottom-5 left-4 z-50 flex flex-col gap-3 sm:bottom-6 sm:left-6" aria-label="Quick contact actions">
    {phone && <a href={`tel:${phone}`} aria-label={`Call ${settings.phone}`} title="Call now" className="grid h-12 w-12 place-items-center rounded-full bg-violet-600 text-white shadow-lg shadow-violet-300/50 transition hover:scale-105 hover:bg-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-200"><PhoneIcon /></a>}
    {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${settings.whatsapp}`} title="Open WhatsApp" className="grid h-12 w-12 place-items-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-300/50 transition hover:scale-105 hover:bg-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-200"><WhatsAppIcon /></a>}
  </div>;
};

export default FloatingContactActions;
