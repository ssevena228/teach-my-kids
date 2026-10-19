import { useSiteSettings } from "../../../site-settings/hooks/useSiteSettings.js";
import { useEffect, useRef, useState } from "react";

const ArrowUpRight = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>;

export default function DifferenceSection({ reasons, onSelect }) {
  const { brandName: configuredBrandName } = useSiteSettings();
  const brandName = configuredBrandName || "our team";
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  const tiltCard = (event) => {
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    const rotateX = ((event.clientY - bounds.top) / bounds.height - 0.5) * -8;
    const rotateY = ((event.clientX - bounds.left) / bounds.width - 0.5) * 8;
    card.style.setProperty("--difference-rotate-x", `${rotateX.toFixed(2)}deg`);
    card.style.setProperty("--difference-rotate-y", `${rotateY.toFixed(2)}deg`);
  };

  const resetTilt = (event) => {
    event.currentTarget.style.setProperty("--difference-rotate-x", "0deg");
    event.currentTarget.style.setProperty("--difference-rotate-y", "0deg");
  };

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setIsVisible(true);
      observer.disconnect();
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return <section id="difference" ref={sectionRef} className="gw-difference-section scroll-mt-24">
    <div className="gw-wrap py-14 sm:py-20">
      <header className="max-w-3xl">
        <p className="gw-difference-eyebrow">The {brandName} Difference</p>
        <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-[-.035em] text-slate-950 sm:text-3xl lg:text-4xl">More than a lesson. A little more confidence.</h2>
        <p className="mt-5 text-sm font-medium leading-7 text-slate-600 sm:text-base sm:leading-8">The right learning environment starts with understanding the student.</p>
      </header>

      <div className="gw-difference-track mt-10 grid gap-5 md:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-7">
        {reasons.map((reason, index) => <article
          key={reason.title}
          onPointerMove={tiltCard}
          onPointerLeave={resetTilt}
          className={`gw-difference-card group ${isVisible ? "is-visible" : ""}`}
          style={{ "--difference-delay": `${index * 90}ms` }}
        >
          <span className="relative z-10 flex items-center gap-4">
            <span className="gw-difference-number">{String(index + 1).padStart(2, "0")}</span>
            <span className="gw-difference-line" aria-hidden="true" />
          </span>
          <span className="relative z-10 mt-6 block text-lg font-extrabold leading-snug text-slate-950 transition-colors sm:text-xl group-hover:text-indigo-500 group-focus-visible:text-indigo-500">{reason.title}</span>
          <span className="relative z-10 mt-3 block max-w-[90%] text-sm font-medium leading-6 text-slate-600 sm:text-[15px]">{reason.description}</span>
          <button type="button" className="gw-difference-arrow" onClick={() => onSelect(reason.enquiry)} aria-label={`${reason.title}: open contact form`}><ArrowUpRight /></button>
        </article>)}
      </div>
    </div>
  </section>;
}
