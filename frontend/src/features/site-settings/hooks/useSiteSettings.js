import { useEffect, useState } from "react";
import { getSiteSettings } from "../api.js";

import { EMPTY_SITE_SETTINGS as defaultSettings } from "../defaults.js";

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
