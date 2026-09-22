import { Children, useEffect, useId, useRef, useState } from "react";

function moveTrack(track, direction) {
  if (!track) return;
  const maximum = track.scrollWidth - track.clientWidth;
  if (maximum < 2) return;
  const positions = Array.from(track.children, (child) => child.offsetLeft);
  const current = track.scrollLeft;
  const left = direction > 0
    ? current >= maximum - 2 ? 0 : positions.find((position) => position > current + 2) ?? maximum
    : current <= 2 ? maximum : positions.findLast((position) => position < current - 2) ?? 0;
  track.scrollTo({ left: Math.min(left, maximum), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
}

export default function FeaturedCarousel({ children, label, tone = "indigo" }) {
  const cards = Children.toArray(children);
  const track = useRef(null);
  const region = useRef(null);
  const id = useId();
  const [autoplay, setAutoplay] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const [index, setIndex] = useState(0);
  const amber = tone === "amber";

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const measure = () => {
      setOverflow(element.scrollWidth > element.clientWidth + 2);
      const offsets = Array.from(element.children, (child) => Math.abs(child.offsetLeft - element.scrollLeft));
      setIndex(offsets.length ? offsets.indexOf(Math.min(...offsets)) : 0);
    };
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    for (const child of element.children) resize.observe(child);
    element.addEventListener("scroll", measure, { passive: true });
    return () => { resize.disconnect(); element.removeEventListener("scroll", measure); };
  }, [cards.length]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.15 });
    if (region.current) observer.observe(region.current);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const changeMotion = () => { if (motion.matches) setAutoplay(false); };
    motion.addEventListener("change", changeMotion);
    return () => { observer.disconnect(); motion.removeEventListener("change", changeMotion); };
  }, []);

  useEffect(() => {
    if (!autoplay || hovered || focused || !visible || !overflow) return;
    const timer = window.setInterval(() => { if (!document.hidden) moveTrack(track.current, 1); }, 3500);
    return () => window.clearInterval(timer);
  }, [autoplay, hovered, focused, visible, overflow]);

  return <div
    ref={region}
    role="region"
    aria-roledescription="carousel"
    aria-label={label}
    className="mt-8 min-w-0"
    onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
    onPointerLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)}
    onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
  >
    {overflow && <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
      <p className="flex items-center gap-2 text-[11px] font-medium text-slate-500"><span className={`h-1.5 w-1.5 rounded-full ${autoplay ? amber ? "bg-amber-500" : "bg-indigo-500" : "bg-slate-300"}`} /><span>{autoplay ? "Auto-sliding · hover to pause" : "Swipe or use the arrows"}</span></p>
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="mr-2 text-xs tabular-nums text-slate-400"><strong className="text-slate-700">{String(index + 1).padStart(2, "0")}</strong> / {String(cards.length).padStart(2, "0")}</span>
        <button type="button" className="gw-carousel-control" aria-label={`${autoplay ? "Pause" : "Play"} ${label} slideshow`} aria-controls={id} onClick={() => { setAutoplay((value) => !value); setFocused(false); }}><span aria-hidden="true">{autoplay ? "Ⅱ" : "▶"}</span></button>
        <button type="button" className="gw-carousel-control" aria-label={`Previous ${label}`} aria-controls={id} onClick={() => moveTrack(track.current, -1)}><span aria-hidden="true">←</span></button>
        <button type="button" className={`gw-carousel-control ${amber ? "!border-amber-200 !bg-amber-100 !text-amber-900" : "!border-indigo-600 !bg-indigo-600 !text-white"}`} aria-label={`Next ${label}`} aria-controls={id} onClick={() => moveTrack(track.current, 1)}><span aria-hidden="true">→</span></button>
      </div>
    </div>}
    <div
      id={id}
      ref={track}
      className="gw-carousel-track"
      tabIndex={overflow ? 0 : undefined}
      aria-label={`${label} cards`}
      onPointerDown={(event) => { if (event.pointerType === "touch") setAutoplay(false); }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); moveTrack(track.current, event.key === "ArrowRight" ? 1 : -1); }
      }}
    >
      {cards.map((card, position) => <div className="gw-carousel-slide" role="group" aria-roledescription="slide" aria-label={`${position + 1} of ${cards.length}`} key={card.key ?? position}>{card}</div>)}
    </div>
  </div>;
}
