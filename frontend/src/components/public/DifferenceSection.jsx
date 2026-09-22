import { useEffect, useRef, useState } from "react";

const ArrowUpRight = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>;

export default function DifferenceSection({ reasons, onSelect }) {
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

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
        <p className="gw-difference-eyebrow">The Grow Wing Difference</p>
        <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-[-.035em] text-slate-950 sm:text-4xl lg:text-[44px]">More than a lesson. A little more confidence.</h2>
        <p className="mt-5 text-base font-medium leading-8 text-slate-500 sm:text-lg">The right learning environment starts with understanding the student.</p>
      </header>

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-7">
        {reasons.map((reason, index) => <button
          type="button"
          key={reason.title}
          onClick={() => onSelect(reason.enquiry)}
          className={`gw-difference-card group ${isVisible ? "is-visible" : ""}`}
          style={{ "--difference-delay": `${index * 90}ms` }}
          aria-label={`${reason.title}: start an enquiry`}
        >
          <span className="relative z-10 flex items-center gap-4">
            <span className="gw-difference-number">{String(index + 1).padStart(2, "0")}</span>
            <span className="gw-difference-line" aria-hidden="true" />
          </span>
          <span className="relative z-10 mt-6 block text-xl font-extrabold leading-snug text-slate-950 transition-colors group-hover:text-indigo-500 group-focus-visible:text-indigo-500">{reason.title}</span>
          <span className="relative z-10 mt-3 block max-w-[90%] text-[15px] font-medium leading-6 text-slate-500">{reason.description}</span>
          <span className="gw-difference-arrow"><ArrowUpRight /></span>
        </button>)}
      </div>
    </div>
  </section>;
}
