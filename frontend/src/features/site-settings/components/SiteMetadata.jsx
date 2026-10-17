import { useEffect } from "react";
import { useSiteSettings } from "../hooks/useSiteSettings.js";
import { imageUrl } from "../../../utils/media.js";

const emptyIcon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'/%3E";

export default function SiteMetadata() {
  const { brandName, logoUrl } = useSiteSettings();

  useEffect(() => {
    document.title = brandName ? `${brandName} | Personal Home Tuition` : "Personal Home Tuition";
    let icon = document.querySelector('link[rel="icon"]');
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    // Uploaded logos may be PNG, JPEG, WebP or SVG; let the browser detect the type.
    icon.removeAttribute("type");
    icon.href = imageUrl(logoUrl) || emptyIcon;
  }, [brandName, logoUrl]);

  return null;
}
