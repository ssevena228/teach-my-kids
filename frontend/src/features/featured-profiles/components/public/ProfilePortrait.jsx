import { useState } from "react";
import { imageUrl } from "../../../../utils/media.js";

function Portrait({ name = "", src, student = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <div className={`relative -mt-12 grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-[1.4rem] border-4 border-white shadow-md sm:h-28 sm:w-28 ${student ? "bg-amber-50 text-amber-700" : "bg-indigo-50 text-indigo-600"}`}>
    {src && failedSrc !== src ? <img src={imageUrl(src)} alt={name} loading="lazy" decoding="async" className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-110" onError={() => setFailedSrc(src)} /> : <span aria-label={`${name} profile`} className="text-3xl font-extrabold tracking-tight">{initials || (student ? "S" : "T")}</span>}
  </div>;
}

export default Portrait;
