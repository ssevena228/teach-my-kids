import { useEffect, useRef } from "react";

export function useCourseAnimations(courses) {
  const sectionRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const cards = [...section.querySelectorAll(".gw-course-card")];
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    cards.forEach((card) => observer.observe(card));
    if (prefersReducedMotion) {
      cards.forEach((card) => card.classList.add("is-visible"));
      return () => observer.disconnect();
    }

    let frameId;
    const updateImageParallax = () => {
      cards.forEach((card) => {
        const bounds = card.getBoundingClientRect();
        if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
        const progress = (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height);
        card.style.setProperty("--course-image-y", `${((progress - 0.5) * 24).toFixed(2)}px`);
      });
      frameId = undefined;
    };
    const requestParallaxUpdate = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(updateImageParallax);
    };

    updateImageParallax();
    window.addEventListener("scroll", requestParallaxUpdate, { passive: true });
    window.addEventListener("resize", requestParallaxUpdate);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", requestParallaxUpdate);
      window.removeEventListener("resize", requestParallaxUpdate);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [courses]);

  return sectionRef;
}
