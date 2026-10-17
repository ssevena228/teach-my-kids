import { isClassCourse } from "./courseUtils.js";

const ArrowUpRight = ({ size = 18 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>;

const handleCardTilt = (event) => {
  // Let touch swipes scroll without measuring and tilting the card on every move.
  if (event.pointerType === "touch") return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const intensity = 8;
  const rotateX = ((event.clientY - bounds.top) / bounds.height - 0.5) * -intensity;
  const rotateY = ((event.clientX - bounds.left) / bounds.width - 0.5) * intensity;
  card.style.setProperty("--course-rotate-x", `${rotateX.toFixed(2)}deg`);
  card.style.setProperty("--course-rotate-y", `${rotateY.toFixed(2)}deg`);
};

const resetCardTilt = (event) => {
  event.currentTarget.style.setProperty("--course-rotate-x", "0deg");
  event.currentTarget.style.setProperty("--course-rotate-y", "0deg");
};

export default function CourseCard({ course, index, onSelect }) {
  const isClass = isClassCourse(course);

  return <button
    type="button"
    onClick={() => onSelect(course.enquiry)}
    onPointerMove={handleCardTilt}
    onPointerLeave={resetCardTilt}
    onPointerUp={resetCardTilt}
    onPointerCancel={resetCardTilt}
    onBlur={resetCardTilt}
    className={`gw-course-card group ${isClass ? "gw-course-card--class" : ""}`}
    style={{ "--course-delay": `${(index + 1) * 55}ms` }}
    aria-label={`Enquire about ${course.title}`}
  >
    {isClass && <span className="gw-course-mobile-folds" aria-hidden="true">
      <span className="gw-course-mobile-fold gw-course-mobile-fold-1" />
      <span className="gw-course-mobile-fold gw-course-mobile-fold-2" />
      <span className="gw-course-mobile-fold gw-course-mobile-fold-3" />
      <span className="gw-course-mobile-fold gw-course-mobile-fold-4" />
    </span>}
    <span className="gw-course-image-wrap">
      <img src={course.image} alt="" className="gw-course-image" loading="lazy" decoding="async" />
      <span className="gw-course-image-shade" aria-hidden="true" />
      <span className="gw-course-card-top">
        <span className="gw-course-number">{String(index + 1).padStart(2, "0")}</span>
        <span className="gw-course-arrow"><ArrowUpRight size={16} /></span>
      </span>
    </span>
    <span className="flex flex-1 flex-col p-5 text-left">
      <span className="text-[11px] font-extrabold uppercase tracking-[.12em] text-indigo-600 transition-colors group-hover:text-indigo-500">{course.tag}</span>
      <span className="mt-2 text-lg font-extrabold leading-tight tracking-tight text-slate-950 sm:text-xl">{course.title}</span>
      <span className="mt-3 text-sm font-medium leading-6 text-slate-600">{course.description}</span>
    </span>
  </button>;
}
