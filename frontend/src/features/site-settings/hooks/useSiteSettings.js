import { useEffect, useState } from "react";
import { getSiteSettings } from "../api.js";

const defaultSettings = {
  brandName: "Grow Wing",
  phone: "6387488141",
  whatsapp: "6387488141",
};

export const useSiteSettings = () => {
  const [siteSettings, setSiteSettings] = useState(defaultSettings);

  useEffect(() => {
    let active = true;
    const handleUpdate = (event) => {
      if (active && event.detail) setSiteSettings({ ...defaultSettings, ...event.detail });
    };
    window.addEventListener("site-settings-updated", handleUpdate);

    getSiteSettings().then(({ data }) => {
      if (active && data?.settings) {
        setSiteSettings({ ...defaultSettings, ...data.settings });
      }
    }).catch(() => {
      if (active) setSiteSettings(defaultSettings);
    });

    return () => { active = false; window.removeEventListener("site-settings-updated", handleUpdate); };
  }, []);

  return siteSettings;
};
