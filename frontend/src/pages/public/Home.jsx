import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../services/api.js";
import { courses, faqs, reasons } from "../../constants/homepage.js";
import FeaturedCarousel from "../../components/public/FeaturedCarousel.jsx";
import { TeacherCard, StudentCard } from "../../components/public/FeaturedProfileCards.jsx";
import CourseExplorer from "../../components/public/CourseExplorer.jsx";
import DifferenceSection from "../../components/public/DifferenceSection.jsx";
import { useSubjects } from "../../hooks/useSubjects.js";

const steps = [["Share your requirements", "A few details about the class, subject, location and schedule."], ["Let us understand your needs", "Our team reviews your request and gets in touch."], ["Meet a suitable tutor", "Discuss the tutor's approach, availability and fees."], ["Take the first step", "Arrange a demo where available, then begin learning."]];
const Heading = ({ eyebrow, title, children }) => <div className="max-w-2xl"><p className="gw-eyebrow">{eyebrow}</p><h2 className="gw-title">{title}</h2>{children && <p className="mt-4 leading-7 text-slate-500">{children}</p>}</div>;

const StepIllustration = ({ step }) => {
  const shared = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
  if (step === 0) return <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden="true">
    <rect x="24" y="15" width="82" height="67" rx="5" fill="#fff" stroke="#64748b" strokeWidth="2" />
    <path d="M29 15h72a5 5 0 0 1 5 5v8H24v-8a5 5 0 0 1 5-5Z" fill="#5b4fe9" />
    <circle cx="31" cy="21.5" r="1.5" fill="#ffbb58" /><circle cx="37" cy="21.5" r="1.5" fill="#ff8c69" />
    <g fill="#f8fafc" stroke="#94a3b8"><rect x="32" y="34" width="66" height="9" rx="2" /><rect x="32" y="48" width="66" height="9" rx="2" /><rect x="32" y="62" width="33" height="9" rx="2" /></g>
    <path d="M72 62h26v12H72z" fill="#6958e8" /><path d="m98 70 14 5-6 3-3 7Z" fill="#39a0a8" stroke="#334155" strokeWidth="1.5" />
    <path d="m35 77 3 3 6-7" {...shared} stroke="#6d5ce8" />
  </svg>;
  if (step === 1) return <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden="true">
    <rect x="70" y="17" width="55" height="43" rx="4" fill="#fff" stroke="#64748b" strokeWidth="2" /><path d="M77 50V38l9-7 9 5 10-11 12 7v18Z" fill="#ddd8ff" /><path d="m77 42 9-8 9 4 10-11 12 6" {...shared} stroke="#6958e8" />
    <rect x="15" y="38" width="32" height="26" rx="3" fill="#fff" stroke="#94a3b8" /><path d="M21 57V46h20v11" fill="#d9d5ff" /><path d="M31 46v11M21 52h20" stroke="#6958e8" />
    <circle cx="61" cy="40" r="12" fill="#f0a47d" /><path d="M50 39c0-12 6-17 13-17 9 0 14 7 11 18l-5-7c-5 3-11 3-16 1Z" fill="#162c4a" /><path d="M47 83c1-19 8-30 18-30 11 0 19 12 20 30Z" fill="#6552e5" /><path d="m49 64-13-7-4 6 16 13" fill="#f0a47d" stroke="#334155" strokeWidth="1.5" /><path d="M68 51c-1 5-4 8-8 8" {...shared} stroke="#334155" />
  </svg>;
  if (step === 2) return <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden="true">
    <circle cx="43" cy="31" r="14" fill="#e69a74" /><path d="M30 30c1-13 7-18 16-16 7 1 11 6 10 15l-7-6c-5 3-10 4-17 2Z" fill="#18324f" /><path d="M18 88c0-27 9-43 25-43 14 0 24 16 25 43Z" fill="#614fe2" />
    <circle cx="97" cy="38" r="13" fill="#d88b68" /><path d="M84 38c-1-12 5-19 13-19 10 0 16 9 13 22l-5-9c-8 3-13 1-18-2Z" fill="#132f4e" /><path d="M75 88c1-24 9-38 23-38s23 14 24 38Z" fill="#b272d1" />
    <path d="m54 65 17 8 16-9 7 7-21 14-24-11Z" fill="#e89b75" stroke="#334155" strokeWidth="1.5" /><path d="M40 32h8M44 28v8M91 39c3 2 7 2 10 0" {...shared} stroke="#334155" />
  </svg>;
  return <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden="true">
    <path d="M22 75h79l9 10H13Z" fill="#9aa8ba" stroke="#475569" strokeWidth="2" /><rect x="24" y="27" width="75" height="49" rx="4" fill="#263f60" /><rect x="30" y="33" width="63" height="37" rx="2" fill="#f7f5ff" />
    <circle cx="62" cy="46" r="8" fill="#da8f6d" /><path d="M54 47c-1-8 3-12 9-12 7 0 10 6 8 13l-4-6c-5 2-8 1-11-1Z" fill="#17314e" /><path d="M46 69c1-10 6-16 16-16s15 6 16 16Z" fill="#8d78ec" />
    <path d="M81 53h8M81 59h8" stroke="#a5b4fc" strokeWidth="2" />
    <rect x="82" y="13" width="44" height="29" rx="4" fill="#fff" stroke="#64748b" strokeWidth="2" /><path d="M82 22h44" stroke="#6958e8" strokeWidth="5" /><path d="M91 9v9M117 9v9" stroke="#64748b" strokeWidth="3" strokeLinecap="round" /><path d="m94 32 4 4 9-10" {...shared} stroke="#6958e8" />
  </svg>;
};

const ActionIcon = ({ type }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">{type === "phone" ? <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1z" /> : <><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.5-5a8.5 8.5 0 1 1 16.5-4z" /><path d="M9 8.5c.5 3 2 4.5 5 5" /></>}</svg>;

const HomeEnquiryCard = ({ contact }) => {
  const phone = String(contact.phone || "").replace(/[^+\d]/g, "");
  const whatsappDigits = String(contact.whatsapp || "").replace(/\D/g, "");
  const whatsapp = whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits;
  return <aside id="enquiry" className="relative scroll-mt-28 overflow-hidden rounded-[2rem] border border-white bg-white p-6 shadow-[0_30px_90px_-25px_rgba(67,56,202,.35)] sm:p-8">
    <div className="absolute -right-14 -top-16 h-40 w-40 rounded-full bg-indigo-100/70" aria-hidden="true" />
    <div className="relative">
      <div className="flex items-center justify-between gap-3"><span className="gw-eyebrow">PERSONAL TUTOR SUPPORT</span><span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">We call you back</span></div>
      <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-950">Let&apos;s find the right tutor.</h2>
      <p className="mt-3 max-w-md text-sm leading-7 text-slate-600">Share the student&apos;s learning needs once. Our team will review the details and help with the next step.</p>
      <div className="mt-6 space-y-3">{["One clear student enquiry form", "Home tuition and online options", "Support from enquiry to tutor matching"].map((item) => <div key={item} className="flex items-center gap-3 text-sm font-medium text-slate-700"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-600">✓</span>{item}</div>)}</div>
      <Link to="/contact?role=student" className="gw-button mt-7 w-full">Fill Student Enquiry Form <span aria-hidden="true">↗</span></Link>
      <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400"><span className="h-px flex-1 bg-slate-200" />or contact now<span className="h-px flex-1 bg-slate-200" /></div>
      <div className="grid grid-cols-2 gap-3">
        <a href={phone ? `tel:${phone}` : "/contact"} className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 text-sm font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100"><ActionIcon type="phone" />Call now</a>
        <a href={whatsapp ? `https://wa.me/${whatsapp}` : "/contact"} target={whatsapp ? "_blank" : undefined} rel={whatsapp ? "noreferrer" : undefined} className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"><ActionIcon type="whatsapp" />WhatsApp</a>
      </div>
      <p className="mt-4 text-center text-xs text-slate-400">Usually responds during support hours</p>
    </div>
  </aside>;
};

export default function Home() {
  const navigate = useNavigate();
  const { subjects } = useSubjects();
  const [featured, setFeatured] = useState({ teachers: [], students: [] });
  const [content, setContent] = useState({ serviceAreas: [], testimonials: [] });
  const [contact, setContact] = useState({ phone: "6387488141", whatsapp: "6387488141" });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tutorSearch, setTutorSearch] = useState("");
  const visibleTeachers = featured.teachers.filter((profile) => [profile.name, ...(profile.subjects || []), ...(profile.locations || [])].some((value) => value.toLowerCase().includes(tutorSearch.trim().toLowerCase())));
  useEffect(() => {
    let active = true;
    Promise.allSettled([api.get("/featured-profiles"), api.get("/homepage"), api.get("/site-settings")]).then(([profiles, homepage, settings]) => {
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
          <h1 className="mt-7 text-4xl font-extrabold leading-[1.12] tracking-[-.045em] text-slate-950 sm:text-6xl">Your trusted<br />home tuition<br /><span className="text-indigo-600">partner.</span></h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">Every child learns differently. Find a tutor who helps yours build understanding, grow in confidence and enjoy the journey.</p>
          <div className="mt-7 flex flex-wrap gap-3"><a href="#enquiry" className="gw-button">Find a Tutor <span aria-hidden="true">↗</span></a><Link to="/contact?role=teacher" className="gw-button-secondary">Teach With Us</Link></div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-slate-600"><span>✓ Class 1–12 & entrance prep</span><span>✓ Home & online enquiries</span></div>
          <div className="mt-8 flex max-w-md items-center gap-5 rounded-2xl border border-white bg-white/60 p-3"><img src="/learning-together.svg" alt="Illustration of a tutor helping a student learn" width="130" height="90" className="w-28 rounded-xl" /><p className="text-sm leading-6 text-slate-600"><strong className="block text-slate-900">Small steps. Meaningful progress.</strong>A learning journey built around your child.</p></div>
        </div>
        <HomeEnquiryCard contact={contact} />
      </div>
      <div className="border-y border-indigo-100 bg-white/60"><div className="gw-wrap flex flex-wrap justify-between gap-4 py-5 text-xs font-bold tracking-wider text-slate-500"><span>LEARNING THAT FITS YOUR LIFE</span><span>SCHOOL SUPPORT</span><span>EXAM PREPARATION</span><span>COMPUTER SKILLS</span></div></div>
    </section>
    <DifferenceSection reasons={reasons} onSelect={enquire} />
    <CourseExplorer courses={courses} onSelect={enquire} />
    <section className="gw-section gw-wrap"><div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr]"><Heading eyebrow="A SUBJECT. A FRESH START." title="Turn “I don't get it” into “I've got this”.">From everyday homework to tricky concepts, tell us where a little support could help.</Heading><div className="grid grid-cols-2 gap-3">{subjects.slice(0, 8).map((subject) => <button onClick={() => enquire({ subject: subject.name })} key={subject._id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left text-sm font-semibold text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600" aria-hidden="true">{subject.icon || "✦"}</span>{subject.name}<span className="ml-auto hidden text-indigo-400 sm:block" aria-hidden="true">↗</span></button>)}</div></div></section>
    <section className="gw-section border-y border-slate-100 bg-white"><div className="gw-wrap"><Heading eyebrow="THE PEOPLE BEHIND THE PROGRESS" title="Top Teachers. Personal guidance.">Explore featured tutors, their subjects and the areas they teach.</Heading><label className="gw-label mt-6 block max-w-md">Search featured tutors by name, subject or location<input className="gw-input" type="search" value={tutorSearch} onChange={(event) => setTutorSearch(event.target.value)} placeholder="e.g. Lucknow or Mathematics" /></label>{!loading && tutorSearch && !visibleTeachers.length && <p role="status" className="mt-5 text-sm text-slate-500">No matching featured tutors. <button className="font-semibold text-indigo-600" onClick={() => setTutorSearch("")}>Clear search</button> or submit your requirements above.</p>}{loading ? <p role="status" className="mt-8 text-slate-500">Loading tutors…</p> : featured.teachers.length ? <FeaturedCarousel label="Top teachers" key={tutorSearch}>{visibleTeachers.map((profile) => <TeacherCard key={profile._id} profile={profile} />)}</FeaturedCarousel> : <div className="mt-8 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/50 p-7"><h3 className="font-semibold">Let's find someone for your requirements.</h3><p className="mt-2 text-sm text-slate-500">{failed ? "Tutor profiles are temporarily unavailable. You can still contact our team." : "Featured tutor profiles will appear here when available. Share your requirements with our team."}</p><a href="#enquiry" className="mt-4 inline-block text-sm font-bold text-indigo-600">Request a Tutor ↗</a></div>}</div></section>
    <section className="gw-journey" id="how-it-works">
      <div className="gw-wrap py-14 sm:py-20">
        <div className="mx-auto max-w-2xl text-center"><p className="gw-eyebrow">FROM FIRST HELLO TO FIRST LESSON</p><h2 className="gw-title">A simple start to something good.</h2></div>
        <div className="relative mx-auto mt-10 grid max-w-5xl gap-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
          {steps.map(([title, text], i) => <article key={title} className="gw-step-card">
            <span className="block text-center text-xl font-extrabold tracking-tight text-indigo-600">0{i + 1}</span>
            <div className="mx-auto mt-2 h-28 w-full max-w-40 text-slate-600"><StepIllustration step={i} /></div>
            <h3 className="mt-4 text-center text-sm font-extrabold text-slate-900">{title}</h3>
            <p className="mt-2 text-center text-xs leading-5 text-slate-500">{text}</p>
            {i < steps.length - 1 && <span className="gw-step-arrow" aria-hidden="true">→</span>}
          </article>)}
        </div>
        <div className="mx-auto mt-6 flex max-w-5xl justify-center sm:justify-end"><a href="#enquiry" className="gw-button rounded-full px-6 py-3 text-xs">Connect with a Tutor <span aria-hidden="true">→</span></a></div>
      </div>
    </section>
    <section className="gw-section bg-[#fff8ee]"><div className="gw-wrap"><Heading eyebrow="LITTLE WINS. BIG MILESTONES." title="Our Toppers & Student Success Stories" />{featured.students.length ? <FeaturedCarousel label="Topper students" tone="amber">{featured.students.map((student) => <StudentCard key={student._id} student={student} />)}</FeaturedCarousel> : <p className="mt-5 max-w-xl leading-7 text-slate-600">Learning is about more than marks. We'll share student milestones here as families choose to share their journeys.</p>}</div></section>
    <section className="gw-section gw-wrap"><Heading eyebrow="IN PARENTS' WORDS" title="Real experiences. Shared with care." />{content.testimonials.length ? <div className="mt-9 grid gap-5 md:grid-cols-3">{content.testimonials.map((review) => <figure key={review._id} className="gw-reason"><p aria-label={`${review.rating} out of 5 stars`} className="text-amber-500">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</p><blockquote className="mt-5 text-base leading-8 text-slate-700">“{review.review}”</blockquote><figcaption className="mt-6 border-t border-slate-100 pt-4"><strong className="block text-sm">{review.name}</strong><span className="text-xs text-slate-500">{review.classGrade}{review.location ? ` · ${review.location}` : ""}</span></figcaption></figure>)}</div> : <p className="mt-5 text-slate-500">Parent stories will be shared here with permission. Have feedback? <Link to="/contact" className="font-semibold text-indigo-600">We'd love to hear from you.</Link></p>}</section>
    <section className="gw-wrap pb-16"><div className="grid gap-8 rounded-[2rem] bg-indigo-950 p-7 text-white sm:p-12 lg:grid-cols-[1fr_auto]"><div><p className="text-xs font-bold tracking-[.18em] text-indigo-300">GOOD TEACHERS MAKE A DIFFERENCE</p><h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Share what you know.<br />Help someone grow.</h2><p className="mt-5 max-w-xl leading-7 text-indigo-200">Tell us your subjects, experience and preferred schedule. Join our tutor registration process to be considered for suitable teaching opportunities.</p><div className="mt-6 flex flex-wrap gap-3 text-xs text-indigo-100"><span className="rounded-full border border-indigo-700 px-3 py-2">Local teaching enquiries</span><span className="rounded-full border border-indigo-700 px-3 py-2">Your preferred schedule</span><span className="rounded-full border border-indigo-700 px-3 py-2">Team review & support</span></div></div><div className="flex flex-col justify-center gap-3"><Link to="/contact?role=teacher" className="rounded-full bg-orange-300 px-7 py-4 text-center text-sm font-bold text-indigo-950">Register as a Tutor ↗</Link><Link to="/career" className="text-center text-sm text-indigo-200 underline underline-offset-4">Explore teaching opportunities</Link></div></div></section>
    <section className="gw-wrap pb-16"><div className="grid gap-6 border-b border-slate-200 pb-14 lg:grid-cols-2"><Heading eyebrow="CLOSER TO HOME" title="Learning, in your neighbourhood." /><div className="self-center">{content.serviceAreas.length ? <div className="flex flex-wrap gap-3">{content.serviceAreas.map((area) => <button onClick={() => enquire({ location: area })} key={area} className="rounded-full border border-indigo-200 bg-white px-5 py-3 text-sm font-semibold text-indigo-700">⌖ {area} ↗</button>)}</div> : <p className="text-slate-500">Tell us your city and locality. Our team will confirm home tuition availability in your area.</p>}<p className="mt-4 text-sm text-slate-500">Looking beyond your neighbourhood? You can also request online tuition.</p></div></div></section>
    <section id="faqs" className="gw-wrap scroll-mt-24 pb-20"><div className="grid gap-9 lg:grid-cols-[.7fr_1fr]"><Heading eyebrow="A LITTLE CLARITY HELPS" title="Questions? Let's answer them.">Need help with something else? <Link className="text-indigo-600 underline" to="/contact">Talk to our team.</Link></Heading><div className="space-y-3">{faqs.map(([question, answer]) => <details key={question} className="group rounded-2xl border border-slate-200 bg-white p-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900">{question}<span aria-hidden="true" className="text-xl text-indigo-500 group-open:rotate-45">+</span></summary><p className="mt-4 text-sm leading-7 text-slate-500">{answer}</p></details>)}</div></div></section>
  </div>;
}
