import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { TeacherCard } from "../../components/public/FeaturedProfileCards.jsx";
import { api } from "../../services/api.js";
import { useSubjects } from "../../hooks/useSubjects.js";

const subjectContent = {
  Mathematics: {
    accent: "From fundamentals to confident problem-solving",
    description: "Build number sense, strengthen core concepts and learn a clear step-by-step approach to solving problems.",
    topics: ["Arithmetic & algebra", "Geometry & mensuration", "Exam problem-solving"],
    outcomes: ["Clearer concepts", "Regular practice", "Better accuracy"],
  },
  Science: {
    accent: "Turn curiosity into clear understanding",
    description: "Connect classroom theory with everyday examples through guided learning across physics, chemistry and biology.",
    topics: ["Core science concepts", "Diagrams & experiments", "Exam-oriented revision"],
    outcomes: ["Stronger fundamentals", "Scientific thinking", "Confident answers"],
  },
  English: {
    accent: "Read, write and communicate with confidence",
    description: "Develop stronger grammar, comprehension, vocabulary and writing skills with focused, level-appropriate support.",
    topics: ["Grammar & vocabulary", "Reading comprehension", "Writing & literature"],
    outcomes: ["Clear communication", "Better expression", "Improved comprehension"],
  },
  Physics: {
    accent: "Understand the ideas behind every formula",
    description: "Learn physics through concept clarity, visual explanation and structured numerical practice for school and entrance goals.",
    topics: ["Mechanics & motion", "Electricity & magnetism", "Numerical problem-solving"],
    outcomes: ["Concept clarity", "Formula application", "Exam readiness"],
  },
  Chemistry: {
    accent: "Make reactions, equations and concepts click",
    description: "Get guided support across physical, organic and inorganic chemistry with a balanced focus on theory and problems.",
    topics: ["Chemical concepts", "Reactions & equations", "Numericals & revision"],
    outcomes: ["Stronger recall", "Logical application", "Structured preparation"],
  },
  Biology: {
    accent: "Learn living systems with clarity and context",
    description: "Understand processes, terminology and diagrams through connected explanations and purposeful revision.",
    topics: ["Cell & human biology", "Genetics & ecology", "Diagrams & terminology"],
    outcomes: ["Concept connections", "Accurate diagrams", "Effective revision"],
  },
  "Computer Science": {
    accent: "Build computational thinking, one concept at a time",
    description: "Strengthen programming logic and computer fundamentals with practical guidance suited to the student's curriculum.",
    topics: ["Programming basics", "Logic & algorithms", "Theory & practical work"],
    outcomes: ["Logical thinking", "Coding confidence", "Practical understanding"],
  },
  Hindi: {
    accent: "भाषा, व्याकरण और अभिव्यक्ति में आत्मविश्वास",
    description: "Improve reading, writing, grammar and literature understanding through patient, curriculum-aligned guidance.",
    topics: ["व्याकरण और शब्दावली", "पठन और लेखन", "गद्य और पद्य"],
    outcomes: ["शुद्ध लेखन", "बेहतर समझ", "आत्मविश्वासपूर्ण अभिव्यक्ति"],
  },
};

const defaultContent = {
  accent: "Personalised support for stronger learning",
  description: "Build clear concepts and better study habits with guidance shaped around the student's level, goals and pace.",
  topics: ["Core concepts", "Guided practice", "Revision & preparation"],
  outcomes: ["Clear understanding", "Consistent practice", "Greater confidence"],
};

const TickIcon = () => (
  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
    <path d="m4 10.5 3.5 3.5L16 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PhoneIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1z" /></svg>;
const WhatsAppIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.5-5a8.5 8.5 0 1 1 16.5-4z" /><path d="M9 8.5c.5 3 2 4.5 5 5" /></svg>;

const SubjectContactCard = ({ subject, settings }) => {
  const phone = String(settings.phone || "").replace(/\D/g, "");
  const whatsappDigits = String(settings.whatsapp || "").replace(/\D/g, "");
  const whatsapp = whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits;
  const subjectQuery = encodeURIComponent(subject);

  return <aside className="relative overflow-hidden rounded-[2rem] bg-white p-6 text-slate-900 shadow-[0_30px_100px_-35px_rgba(139,92,246,.8)] sm:p-8">
    <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-indigo-50" />
    <div className="relative">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-black uppercase tracking-[.18em] text-indigo-600">Personal tutor support</span>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">We call you back</span>
      </div>
      <h2 className="mt-6 text-3xl font-black tracking-tight text-slate-950">Let&apos;s find the right {subject} tutor.</h2>
      <p className="mt-3 text-sm leading-7 text-slate-500">Choose whether you are looking for a tutor or want to teach. We&apos;ll open the right form with {subject} already selected.</p>

      <ul className="mt-6 space-y-4">
        {["One clear enquiry form", "Home tuition and online options", "Support from enquiry to tutor matching"].map((item) => <li key={item} className="flex items-center gap-3 text-sm font-semibold text-slate-700"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-50 text-indigo-600"><TickIcon /></span>{item}</li>)}
      </ul>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link to={`/contact?role=student&subject=${subjectQuery}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700">I&apos;m a Student <span aria-hidden="true">↗</span></Link>
        <Link to={`/contact?role=teacher&subject=${subjectQuery}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100">I&apos;m a Teacher <span aria-hidden="true">↗</span></Link>
      </div>

      {(phone || whatsapp) && <>
        <div className="my-7 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[.14em] text-slate-400"><span className="h-px flex-1 bg-slate-200" />Or contact now<span className="h-px flex-1 bg-slate-200" /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          {phone && <a href={`tel:${phone}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50"><PhoneIcon />Call now</a>}
          {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100"><WhatsAppIcon />WhatsApp</a>}
        </div>
      </>}
      <p className="mt-5 text-center text-xs text-slate-400">Usually responds during support hours</p>
    </div>
  </aside>;
};

export default function SubjectDetails() {
  const { subjectId } = useParams();
  const { subjects, loading: subjectsLoading, error: subjectsError } = useSubjects();
  const subject = subjects.find((item) => item.slug.toLowerCase() === subjectId?.toLowerCase());
  const [specialists, setSpecialists] = useState([]);
  const [settings, setSettings] = useState({ phone: "6387488141", whatsapp: "6387488141" });

  useEffect(() => {
    let active = true;
    api.get("/featured-profiles").then(({ data }) => {
      if (active) setSpecialists(data.specialists || []);
    }).catch(() => {
      if (active) setSpecialists([]);
    });
    api.get("/site-settings").then(({ data }) => {
      if (active && data?.settings) setSettings(data.settings);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  if (subjectsLoading) {
    return <section className="gw-section gw-wrap"><p className="text-sm text-slate-500">Loading subject...</p></section>;
  }

  if (!subject) {
    return <section className="gw-section gw-wrap">
      <h1 className="gw-title">{subjectsError ? "Subjects are temporarily unavailable." : "Subject not found."}</h1>
      <Link to="/subjects" className="mt-6 inline-flex text-sm font-semibold text-indigo-600">← Browse all subjects</Link>
    </section>;
  }

  const subjectName = subject.name;
  const content = subjectContent[subjectName] || { ...defaultContent, description: subject.description || defaultContent.description };
  const matchingSpecialists = specialists.filter((profile) => (profile.subjects || []).some((item) => item.trim().toLowerCase() === subjectName.toLowerCase()));

  return <>
    <section className="relative overflow-hidden bg-[#120a24] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_8%,rgba(124,58,237,.42),transparent_36%),radial-gradient(circle_at_8%_90%,rgba(79,70,229,.24),transparent_35%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:44px_44px]" />

      <div className="gw-wrap relative py-10 sm:py-14 lg:py-16">
        <Link to="/subjects" className="inline-flex items-center gap-2 text-sm font-semibold text-violet-200 transition hover:text-white">← All subjects</Link>

        <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(380px,.88fr)] lg:gap-12">
          <div className="py-2 lg:py-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[11px] font-bold uppercase tracking-[.16em] text-violet-100 backdrop-blur">
              <span className="text-violet-400">{subject.icon || "✦"}</span> {subjectName} tuition · Lucknow
            </div>

            <h1 className="mt-7 max-w-3xl text-4xl font-black leading-[1.08] tracking-[-.04em] sm:text-5xl lg:text-[3.5rem]">
              {subjectName} tuition that builds <span className="bg-gradient-to-r from-fuchsia-300 to-violet-300 bg-clip-text text-transparent">real confidence.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-lg font-semibold text-violet-100">{content.accent}</p>
            <p className="mt-3 max-w-2xl text-base leading-7 text-slate-300">{content.description}</p>

            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3">
              {content.outcomes.map((item) => <span key={item} className="inline-flex items-center gap-2 text-sm font-medium text-slate-200"><span className="grid h-5 w-5 place-items-center rounded-full bg-violet-500/20 text-violet-300"><TickIcon /></span>{item}</span>)}
            </div>

            <div className="mt-9 rounded-2xl border border-white/10 bg-white/[.06] p-5 backdrop-blur-sm sm:p-6">
              <p className="text-[11px] font-bold uppercase tracking-[.18em] text-violet-300">Learning focus</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {content.topics.map((topic, index) => <div key={topic} className="flex items-start gap-3 sm:block">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-violet-500/20 text-xs font-black text-violet-200">0{index + 1}</span>
                  <p className="pt-1 text-sm font-semibold text-white sm:mt-3 sm:pt-0">{topic}</p>
                </div>)}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-[#0c0718]/60 px-2 py-4 text-center">
              <div className="px-2"><strong className="block text-sm text-white sm:text-base">Classes 1–12</strong><span className="mt-1 block text-[11px] text-slate-400">Level-based support</span></div>
              <div className="px-2"><strong className="block text-sm text-white sm:text-base">Home or online</strong><span className="mt-1 block text-[11px] text-slate-400">Choose your mode</span></div>
              <div className="px-2"><strong className="block text-sm text-white sm:text-base">1-to-1 guidance</strong><span className="mt-1 block text-[11px] text-slate-400">Personal attention</span></div>
            </div>
          </div>

          <SubjectContactCard subject={subjectName} settings={settings} />
        </div>
      </div>
    </section>

    {matchingSpecialists.length > 0 && <section className="bg-slate-50">
      <div className="gw-section gw-wrap">
        <p className="gw-eyebrow">SUBJECT SPECIALISTS</p>
        <h2 className="gw-title">Teachers who specialize in {subjectName}.</h2>
        <p className="mt-4 max-w-2xl text-slate-500">Explore profiles selected by our team, then share your requirements to check availability.</p>
        <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{matchingSpecialists.map((profile) => <TeacherCard key={profile._id} profile={profile} />)}</div>
      </div>
    </section>}
  </>;
}
