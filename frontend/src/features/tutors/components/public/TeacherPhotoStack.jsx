import { useState } from "react";
import { imageUrl } from "../../../../utils/media.js";

export default function TeacherPhotoStack({ profile, large = false }) {
  const [spread, setSpread] = useState(false);
  const [failed, setFailed] = useState([]);
  const initials = profile.name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const photos = [...new Set([...(profile.galleryImages || []), profile.imageUrl].filter(Boolean))].slice(-3);
  const items = photos.length ? photos : [""];

  return <button
    type="button"
    className={`gw-teacher-stack ${large ? "is-large" : ""} ${spread ? "is-spread" : ""}`}
    data-count={items.length}
    aria-label={`${spread ? "Close" : "View"} ${profile.name}'s photo stack`}
    aria-expanded={spread}
    onClick={() => setSpread((value) => !value)}
    onBlur={() => setSpread(false)}
  >
    {items.map((src, index) => <span className="gw-teacher-stack-item" key={src || "fallback"}>
      {src && !failed.includes(src)
        ? <img src={imageUrl(src)} alt={`${profile.name}${items.length > 1 ? ` photo ${index + 1}` : ""}`} loading="lazy" decoding="async" onError={() => setFailed((current) => [...current, src])} />
        : <span className="gw-teacher-stack-fallback" aria-label={`${profile.name} profile`}>{initials || "T"}</span>}
    </span>)}
  </button>;
}
