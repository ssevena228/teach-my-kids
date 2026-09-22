import { useEffect, useState } from "react";
import { api } from "../services/api.js";

const defaultSettings = {
  brandName: "Grow Wing",
  phone: "6387488141",
  whatsapp: "6387488141",
};

export const useSiteSettings = () => {
  const [siteSettings, setSiteSettings] = useState(defaultSettings);

  useEffect(() => {
    let active = true;

    api.get("/site-settings").then(({ data }) => {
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
