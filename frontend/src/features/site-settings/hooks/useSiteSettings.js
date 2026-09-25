import { useEffect, useState } from "react";
import { getSiteSettings } from "../api.js";

const defaultSettings = {
  brandName: "Grow Wing",
  phone: "6306340711",
  whatsapp: "6306340711",
};

export const useSiteSettings = () => {
  const [siteSettings, setSiteSettings] = useState(defaultSettings);

  useEffect(() => {
    let active = true;

    getSiteSettings().then(({ data }) => {
      if (active && data?.settings) {
        setSiteSettings({ ...defaultSettings, ...data.settings });
      }
    }).catch(() => {
      if (active) setSiteSettings(defaultSettings);
    });

    return () => { active = false; };
  }, []);

  return siteSettings;
};
