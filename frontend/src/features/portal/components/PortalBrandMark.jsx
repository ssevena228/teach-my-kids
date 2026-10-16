import { useSiteSettings } from "../../site-settings/hooks/useSiteSettings.js";
import { imageUrl } from "../../../utils/media.js";

const PortalBrandMark = () => {
  const settings = useSiteSettings();
  const initials = String(settings.brandName || "Teach My Kids")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return settings.logoUrl
    ? <span className="flex h-14 max-w-52 items-center"><img src={imageUrl(settings.logoUrl)} alt={`${settings.brandName} logo`} className="h-full w-auto max-w-full object-contain object-left" /></span>
    : <span className="grid h-12 min-w-12 place-items-center rounded-2xl bg-violet-600 px-2 text-sm font-black text-white" aria-label={`${settings.brandName} logo`}>{initials}</span>;
};

export default PortalBrandMark;
