import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getFeaturedProfiles } from "../../features/featured-profiles/api.js";
import { getHomepage } from "../../features/homepage/api.js";
import { getSiteSettings } from "../../features/site-settings/api.js";
import { courses, faqs, reasons } from "../../features/homepage/constants.js";
import FeaturedCarousel from "../../components/public/FeaturedCarousel.jsx";
import { TeacherCard, StudentCard } from "../../features/featured-profiles/index.js";
import CourseExplorer from "../../features/homepage/components/public/CourseExplorer.jsx";
import DifferenceSection from "../../features/homepage/components/public/DifferenceSection.jsx";
import { useSubjects } from "../../features/subjects/hooks/useSubjects.js";
import HomeSectionHeading from "../../features/homepage/components/public/home/HomeSectionHeading.jsx";
import HomeJourneyIllustration from "../../features/homepage/components/public/home/HomeJourneyIllustration.jsx";
import HomeEnquiryCard from "../../features/homepage/components/public/home/HomeEnquiryCard.jsx";

const steps = [["Share your requirements", "A few details about the class, subject, location and schedule."], ["Let us understand your needs", "Our team reviews your request and gets in touch."], ["Meet a suitable tutor", "Discuss the tutor's approach, availability and fees."], ["Take the first step", "Arrange a demo where available, then begin learning."]];
export default function Home() {
  const navigate = useNavigate();
  const { subjects } = useSubjects();
  const [featured, setFeatured] = useState({ teachers: [], students: [] });
  const [content, setContent] = useState({ serviceAreas: [], testimonials: [] });
  const [contact, setContact] = useState({ phone: "6387488141", whatsapp: "6387488141" });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.allSettled([getFeaturedProfiles(), getHomepage(), getSiteSettings()]).then(([profiles, homepage, settings]) => {
      if (!active) return;
      if (profiles.status === "fulfilled") setFeatured(profiles.value.data);
      if (homepage.status === "fulfilled") setContent(homepage.value.data.content);
      if (settings.status === "fulfilled") setContact(settings.value.data.settings);
      setFailed(profiles.status === "rejected" || homepage.status === "rejected"); setLoading(false);
    });
    return () => { active = false; };
  }, []);
  const enquire = (next) => {
    const params = new URLSearchParams({ role: "student", ...next });
    navigate(`/contact?${params.toString()}`);
  };
  return <div className="gw-home">
    <section className="gw-hero">
      <div className="gw-wrap grid items-center gap-12 py-12 lg:grid-cols-[1.1fr_1fr] lg:py-20">
        <div>
          <span className="gw-pill"><span className="h-2 w-2 rounded-full bg-orange-400" /> BIG DREAMS. PERSONAL ATTENTION.</span>
          <h1 className="mt-7 text-3xl font-extrabold leading-[1.12] tracking-[-.045em] text-slate-950 sm:text-4xl md:text-5xl lg:text-6xl">Your trusted<br />home tuition<br /><span className="text-indigo-600">partner.</span></h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">Every child learns differently. Find a tutor who helps yours build understanding, grow in confidence and enjoy the journey.</p>
          <div className="mt-7 flex flex-wrap gap-3"><a href="#enquiry" className="gw-button">Find a Tutor <span aria-hidden="true">↗</span></a><Link to="/contact?role=teacher" className="gw-button-secondary">Teach With Us</Link></div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-slate-600"><span>✓ Class 1–12 & entrance prep</span><span>✓ Home & online enquiries</span></div>
          <div className="mt-8 flex max-w-md items-center gap-5 rounded-2xl border border-white bg-white/60 p-3"><img src="/learning-together.svg" alt="Illustration of a tutor helping a student learn" width="130" height="90" className="w-28 rounded-xl" /><p className="text-sm leading-6 text-slate-600"><strong className="block text-slate-900">Small steps. Meaningful progress.</strong>A learning journey built around your child.</p></div>
        </div>
        <HomeEnquiryCard contact={contact} />
      </div>
      <div className="gw-marquee" aria-label="Learning services">
        <div className="gw-marquee-track">
          <div className="gw-marquee-group">
            <span className="gw-marquee-item">Learning That Fits Your Life</span>
            <span className="gw-marquee-item">School Support</span>
            <span className="gw-marquee-item">Exam Preparation</span>
            <span className="gw-marquee-item">Computer Skills</span>
          </div>
          <div className="gw-marquee-group" aria-hidden="true">
            <span className="gw-marquee-item">Learning That Fits Your Life</span>
            <span className="gw-marquee-item">School Support</span>
            <span className="gw-marquee-item">Exam Preparation</span>
            <span className="gw-marquee-item">Computer Skills</span>
          </div>
        </div>
      </div>
    </section>
    <DifferenceSection reasons={reasons} onSelect={enquire} />
    <CourseExplorer courses={courses} onSelect={enquire} />
    <section className="gw-section gw-wrap"><div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr]"><HomeSectionHeading eyebrow="A SUBJECT. A FRESH START." title="Turn “I don't get it” into “I've got this”.">From everyday homework to tricky concepts, tell us where a little support could help.</HomeSectionHeading><div className="grid grid-cols-2 gap-3">{subjects.slice(0, 8).map((subject) => <button onClick={() => enquire({ subject: subject.name })} key={subject._id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left text-sm font-semibold text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600" aria-hidden="true">{subject.icon || "✦"}</span>{subject.name}<span className="ml-auto hidden text-indigo-400 sm:block" aria-hidden="true">↗</span></button>)}</div></div></section>
    <section className="gw-section border-y border-slate-100 bg-white"><div className="gw-wrap"><HomeSectionHeading eyebrow="THE PEOPLE BEHIND THE PROGRESS" title="Top Teachers. Personal guidance.">Explore featured tutors, their subjects and the areas they teach.</HomeSectionHeading>{loading ? <p role="status" className="mt-8 text-slate-600">Loading tutors…</p> : featured.teachers.length ? <FeaturedCarousel label="Top teachers">{featured.teachers.map((profile) => <TeacherCard key={profile._id} profile={profile} />)}</FeaturedCarousel> : <div className="mt-8 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/50 p-7"><h3 className="font-semibold">Let's find someone for your requirements.</h3><p className="mt-2 text-sm text-slate-600">{failed ? "Tutor profiles are temporarily unavailable. You can still contact our team." : "Featured tutor profiles will appear here when available. Share your requirements with our team."}</p><a href="#enquiry" className="mt-4 inline-block text-sm font-bold text-indigo-600">Request a Tutor ↗</a></div>}</div></section>
    <section className="gw-journey" id="how-it-works">
      <div className="gw-wrap py-14 sm:py-20">
        <div className="mx-auto max-w-2xl text-center"><p className="gw-eyebrow">FROM FIRST HELLO TO FIRST LESSON</p><h2 className="gw-title">A simple start to something good.</h2></div>
        <div className="relative mx-auto mt-10 grid max-w-5xl gap-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
          {steps.map(([title, text], i) => <article key={title} className="gw-step-card">
            <span className="block text-center text-xl font-extrabold tracking-tight text-indigo-600">0{i + 1}</span>
            <div className="mx-auto mt-2 h-28 w-full max-w-40 text-slate-600"><HomeJourneyIllustration step={i} /></div>
            <h3 className="mt-4 text-center text-sm font-extrabold text-slate-900">{title}</h3>
            <p className="mt-2 text-center text-xs leading-5 text-slate-600">{text}</p>
            {i < steps.length - 1 && <span className="gw-step-arrow" aria-hidden="true">→</span>}
          </article>)}
        </div>
        <div className="mx-auto mt-6 flex max-w-5xl justify-center sm:justify-end"><a href="#enquiry" className="gw-button rounded-full px-6 py-3 text-xs">Connect with a Tutor <span aria-hidden="true">→</span></a></div>
      </div>
    </section>
    <section className="gw-section bg-[#fff8ee]"><div className="gw-wrap"><HomeSectionHeading eyebrow="LITTLE WINS. BIG MILESTONES." title="Our Toppers & Student Success Stories" />{featured.students.length ? <FeaturedCarousel label="Topper students" tone="amber">{featured.students.map((student) => <StudentCard key={student._id} student={student} />)}</FeaturedCarousel> : <p className="mt-5 max-w-xl leading-7 text-slate-600">Learning is about more than marks. We'll share student milestones here as families choose to share their journeys.</p>}</div></section>
    <section className="gw-section gw-wrap">
      <HomeSectionHeading eyebrow="IN PARENTS' WORDS" title="Real experiences. Shared with care." />
      {content.testimonials.length ? <FeaturedCarousel label="Parent testimonials">
        {content.testimonials.map((review) => <figure key={review._id} className="flex h-full min-h-32 flex-col overflow-hidden rounded-xl border border-slate-200 border-t-[3px] border-t-amber-500 bg-white px-4 py-3 shadow-sm">
          <p aria-label={`${review.rating} out of 5 stars`} className="text-[11px] leading-none tracking-wide"><span className="text-amber-500">{"★".repeat(review.rating)}</span><span className="text-slate-200">{"★".repeat(5 - review.rating)}</span></p>
          <blockquote className="mt-2 flex-1 text-xs font-medium leading-5 text-slate-800 sm:text-sm">&quot;{review.review}&quot;</blockquote>
          <figcaption className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-700 sm:text-xs">
            <strong className="font-bold text-slate-900">{review.name}</strong>
            <span aria-hidden="true" className="text-slate-300">·</span><span>{review.classGrade}</span>
            {review.location && <><span aria-hidden="true" className="text-slate-300">·</span><span>{review.location}</span></>}
          </figcaption>
        </figure>)}
      </FeaturedCarousel> : <p className="mt-5 text-slate-600">Parent stories will be shared here with permission. Have feedback? <Link to="/contact" className="font-semibold text-indigo-600">We&apos;d love to hear from you.</Link></p>}
    </section>
    <section className="gw-wrap pb-16"><div className="grid gap-8 rounded-[2rem] bg-indigo-950 p-7 text-white sm:p-12 lg:grid-cols-[1fr_auto]"><div><p className="text-[11px] font-bold tracking-[.18em] text-indigo-300 sm:text-xs">GOOD TEACHERS MAKE A DIFFERENCE</p><h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">Share what you know.<br />Help someone grow.</h2><p className="mt-5 max-w-xl text-sm leading-7 text-indigo-200 sm:text-base">Tell us your subjects, experience and preferred schedule. Join our tutor registration process to be considered for suitable teaching opportunities.</p><div className="mt-6 flex flex-wrap gap-3 text-xs text-indigo-100"><span className="rounded-full border border-indigo-700 px-3 py-2">Local teaching enquiries</span><span className="rounded-full border border-indigo-700 px-3 py-2">Your preferred schedule</span><span className="rounded-full border border-indigo-700 px-3 py-2">Team review & support</span></div></div><div className="flex flex-col justify-center gap-3"><Link to="/contact?role=teacher" className="rounded-full bg-orange-300 px-7 py-4 text-center text-sm font-bold text-indigo-950">Register as a Tutor ↗</Link><Link to="/career" className="text-center text-sm text-indigo-200 underline underline-offset-4">Explore teaching opportunities</Link></div></div></section>
    <section id="faqs" className="gw-wrap scroll-mt-24 pb-20"><div className="grid gap-9 lg:grid-cols-[.7fr_1fr]"><HomeSectionHeading eyebrow="A LITTLE CLARITY HELPS" title="Questions? Let's answer them.">Need help with something else? <Link className="text-indigo-600 underline" to="/contact">Talk to our team.</Link></HomeSectionHeading><div className="space-y-3">{faqs.map(([question, answer]) => <details key={question} className="group rounded-2xl border border-slate-200 bg-white p-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900">{question}<span aria-hidden="true" className="text-xl text-indigo-500 group-open:rotate-45">+</span></summary><p className="mt-4 text-sm leading-7 text-slate-600">{answer}</p></details>)}</div></div></section>
  </div>;
}
