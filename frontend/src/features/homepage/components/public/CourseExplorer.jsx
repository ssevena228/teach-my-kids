import CourseCard from "./course/CourseCard.jsx";
import { isClassCourse } from "./course/courseUtils.js";
import { useCourseAnimations } from "./course/useCourseAnimations.js";

const ArrowUpRight = ({ size = 18 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>;

export default function CourseExplorer({ courses, onSelect }) {
  const sectionRef = useCourseAnimations(courses);
  const classCourses = courses.filter(isClassCourse);
  const otherCourses = courses.filter((course) => !isClassCourse(course));

  return <section ref={sectionRef} id="courses" className="gw-course-section scroll-mt-24">
    <div className="gw-wrap py-14 sm:py-20">
      <header className="mx-auto max-w-3xl text-center">
        <p className="gw-course-eyebrow">Every Stage, Every Ambition</p>
        <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-[-.035em] text-slate-950 sm:text-3xl lg:text-4xl">Where would you like to begin?</h2>
        <button type="button" onClick={() => document.querySelector("#courses-grid")?.scrollIntoView({ behavior: "smooth", block: "start" })} className="gw-course-prompt">
          Choose a course to start your enquiry <ArrowUpRight />
        </button>
      </header>

      <div id="courses-grid" className="mt-12 grid scroll-mt-32 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
        <div className="gw-course-class-track">
          {classCourses.map((course, index) => <CourseCard key={course.title} course={course} index={index} onSelect={onSelect} />)}
        </div>
        <div className="gw-course-other-grid">
          {otherCourses.map((course, index) => <CourseCard key={course.title} course={course} index={index + classCourses.length} onSelect={onSelect} />)}
        </div>
      </div>

      <p className="gw-course-note">Tutor availability is confirmed individually for your subject, location and schedule.</p>
    </div>
  </section>;
}
