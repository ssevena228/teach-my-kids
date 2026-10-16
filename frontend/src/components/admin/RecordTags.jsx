import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function RecordTags({ items = [], limit = 3, label = "items" }) {
  const [position, setPosition] = useState(null);
  const triggerRef = useRef(null);
  const popupRef = useRef(null);
  const popupId = useId();
  const values = items.filter(Boolean);

  useEffect(() => {
    if (!position) return undefined;
    popupRef.current?.focus();
    const closeOutside = (event) => {
      if (!triggerRef.current?.contains(event.target) && !popupRef.current?.contains(event.target)) setPosition(null);
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setPosition(null);
      triggerRef.current?.focus();
    };
    const closeOnScroll = (event) => {
      if (!popupRef.current?.contains(event.target)) setPosition(null);
    };
    const close = () => setPosition(null);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("scroll", closeOnScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [position]);

  const toggle = () => {
    if (position) { setPosition(null); return; }
    const rect = triggerRef.current.getBoundingClientRect();
    const edge = 8;
    const width = Math.min(300, window.innerWidth - edge * 2);
    const below = window.innerHeight - rect.bottom - edge - 6;
    const above = rect.top - edge - 6;
    const openAbove = below < 200 && above > below;
    setPosition({
      width,
      left: Math.max(edge, Math.min(rect.left, window.innerWidth - width - edge)),
      top: openAbove ? undefined : rect.bottom + 6,
      bottom: openAbove ? window.innerHeight - rect.top + 6 : undefined,
      maxHeight: Math.max(0, Math.min(280, openAbove ? above : below)),
    });
  };

  if (!values.length) return <span className="text-xs text-slate-400">Not specified</span>;
  const tags = (entries) => entries.map((value, index) => <span key={`${value}-${index}`} className="admin-record-tag">{value}</span>);
  return <div className="admin-record-tags">
    <div className="flex flex-wrap gap-1.5">{tags(values.slice(0, limit))}</div>
    {values.length > limit && <button ref={triggerRef} type="button" onClick={toggle}
      aria-expanded={Boolean(position)} aria-controls={position ? popupId : undefined} aria-haspopup="dialog"
      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-indigo-500">
      +{values.length - limit} more {label}
      <span aria-hidden="true" className={`text-[10px] transition-transform ${position ? "rotate-180" : ""}`}>▾</span>
    </button>}
    {position && createPortal(<div ref={popupRef} id={popupId} role="dialog" aria-label={`All ${label}`} tabIndex={-1}
      style={position} className="fixed z-[1000] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-4 shadow-xl outline-none"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget) && !triggerRef.current?.contains(event.relatedTarget)) setPosition(null);
      }}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="text-xs font-semibold capitalize text-slate-700">All {label} · {values.length}</span>
        <button type="button" aria-label={`Close ${label}`} className="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500"
          onClick={() => { setPosition(null); triggerRef.current?.focus(); }}>×</button>
      </div>
      <div className="flex flex-wrap gap-1.5">{tags(values)}</div>
    </div>, document.body)}
  </div>;
}
