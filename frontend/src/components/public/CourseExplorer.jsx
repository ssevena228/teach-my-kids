const ArrowUpRight = ({ size = 18 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>;

const handleCardTilt = (event) => {
  if (event.pointerType === "touch") return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const rotateX = ((event.clientY - bounds.top) / bounds.height - 0.5) * -8;
  const rotateY = ((event.clientX - bounds.left) / bounds.width - 0.5) * 8;
  card.style.setProperty("--course-rotate-x", `${rotateX.toFixed(2)}deg`);
  card.style.setProperty("--course-rotate-y", `${rotateY.toFixed(2)}deg`);
};

const resetCardTilt = (event) => {
  event.currentTarget.style.setProperty("--course-rotate-x", "0deg");
  event.currentTarget.style.setProperty("--course-rotate-y", "0deg");
};

const CourseCard = ({ course, index, onSelect }) => <button
  type="button"
  onClick={() => onSelect(course.enquiry)}
  onPointerMove={handleCardTilt}
  onPointerLeave={resetCardTilt}
  onBlur={resetCardTilt}
  className="gw-course-card group"
  style={{ "--course-delay": `${(index + 1) * 55}ms` }}
  aria-label={`Enquire about ${course.title}`}
>
  <span className="gw-course-image-wrap">
    <img src={course.image} alt="" className="gw-course-image" loading="lazy" decoding="async" />
    <span className="gw-course-image-shade" aria-hidden="true" />
    <span className="gw-course-card-top">
      <span className="gw-course-number">{String(index + 1).padStart(2, "0")}</span>
      <span className="gw-course-arrow"><ArrowUpRight size={16} /></span>
    </span>
  </span>
  <span className="flex flex-1 flex-col p-6 text-left">
    <span className="text-[11px] font-extrabold uppercase tracking-[.12em] text-indigo-600 transition-colors group-hover:text-indigo-500">{course.tag}</span>
    <span className="mt-2 text-xl font-extrabold leading-tight tracking-tight text-slate-950">{course.title}</span>
    <span className="mt-3 text-sm font-medium leading-6 text-slate-600">{course.description}</span>
  </span>
</button>;

export default function CourseExplorer({ courses, onSelect }) {
  return <section id="courses" className="gw-course-section scroll-mt-24">
    <div className="gw-wrap py-14 sm:py-20">
      <header className="mx-auto max-w-3xl text-center">
        <p className="gw-course-eyebrow">Every Stage, Every Ambition</p>
        <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-[-.035em] text-slate-950 sm:text-4xl lg:text-[46px]">Where would you like to begin?</h2>
        <button type="button" onClick={() => document.querySelector("#courses-grid")?.scrollIntoView({ behavior: "smooth", block: "start" })} className="gw-course-prompt">
          Choose a course to start your enquiry <ArrowUpRight />
        </button>
      </header>

      <div id="courses-grid" className="mt-12 grid scroll-mt-32 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
        {courses.map((course, index) => <CourseCard key={course.title} course={course} index={index} onSelect={onSelect} />)}
      </div>

      <p className="gw-course-note">Tutor availability is confirmed individually for your subject, location and schedule.</p>
    </div>
  </section>;
}
