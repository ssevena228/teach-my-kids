import { Children, useEffect, useRef, useState } from "react";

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

export default function FeaturedCarousel({ children, label }) {
  const cards = Children.toArray(children);
  const track = useRef(null);
  const region = useRef(null);
  const [autoplay, setAutoplay] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const measure = () => {
      setOverflow(element.scrollWidth > element.clientWidth + 2);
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
    if (!autoplay || hovered || !visible || !overflow) return;
    const timer = window.setInterval(() => { if (!document.hidden) moveTrack(track.current, 1); }, 3500);
    return () => window.clearInterval(timer);
  }, [autoplay, hovered, visible, overflow]);

  return <div
    ref={region}
    role="region"
    aria-roledescription="carousel"
    aria-label={label}
    className="mt-8 min-w-0"
    onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
    onPointerLeave={() => setHovered(false)}
  >
    <div
      ref={track}
      className="gw-carousel-track"
      tabIndex={overflow ? 0 : undefined}
      aria-label={`${label} cards`}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); moveTrack(track.current, event.key === "ArrowRight" ? 1 : -1); }
      }}
    >
      {cards.map((card, position) => <div className="gw-carousel-slide" role="group" aria-roledescription="slide" aria-label={`${position + 1} of ${cards.length}`} key={card.key ?? position}>{card}</div>)}
    </div>
  </div>;
}
