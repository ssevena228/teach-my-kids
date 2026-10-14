import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { TeacherCard } from "../../features/featured-profiles/index.js";
import { getFeaturedProfiles } from "../../features/featured-profiles/api.js";
import { getSiteSettings } from "../../features/site-settings/api.js";
import { useSubjects } from "../../features/subjects/hooks/useSubjects.js";
import SubjectContactCard from "../../features/subjects/components/public/SubjectContactCard.jsx";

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

export default function SubjectDetails() {
  const { subjectId } = useParams();
  const { subjects, loading: subjectsLoading, error: subjectsError } = useSubjects();
  const subject = subjects.find((item) => item.slug.toLowerCase() === subjectId?.toLowerCase());
  const [specialists, setSpecialists] = useState([]);
  const [settings, setSettings] = useState({ phone: "6387488141", whatsapp: "6387488141" });

  useEffect(() => {
    let active = true;
    getFeaturedProfiles().then(({ data }) => {
      if (active) setSpecialists(data.specialists || []);
    }).catch(() => {
      if (active) setSpecialists([]);
    });
    getSiteSettings().then(({ data }) => {
      if (active && data?.settings) setSettings(data.settings);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  if (subjectsLoading) {
    return <section className="gw-section gw-wrap"><p className="text-sm text-slate-600">Loading subject...</p></section>;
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
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-[10px] font-bold uppercase tracking-[.15em] text-violet-100 backdrop-blur sm:px-4 sm:text-[11px]">
              <span className="text-violet-400">{subject.icon || "✦"}</span> {subjectName} tuition · Lucknow
            </div>

            <h1 className="mt-6 max-w-3xl text-2xl font-extrabold leading-[1.18] tracking-tight sm:mt-7 sm:text-3xl lg:text-4xl">
              {subjectName} tuition that builds <span className="bg-gradient-to-r from-fuchsia-300 to-violet-300 bg-clip-text text-transparent">real confidence.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm font-semibold leading-6 text-violet-100 sm:mt-5 sm:text-base sm:leading-7">{content.accent}</p>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-200 sm:leading-7">{content.description}</p>

            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3">
              {content.outcomes.map((item) => <span key={item} className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 sm:text-sm"><span className="grid h-5 w-5 place-items-center rounded-full bg-violet-500/20 text-violet-300"><TickIcon /></span>{item}</span>)}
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
              <div className="px-2"><strong className="block text-sm text-white sm:text-base">Classes 1–12</strong><span className="mt-1 block text-[11px] text-slate-300">Level-based support</span></div>
              <div className="px-2"><strong className="block text-sm text-white sm:text-base">Home or online</strong><span className="mt-1 block text-[11px] text-slate-300">Choose your mode</span></div>
              <div className="px-2"><strong className="block text-sm text-white sm:text-base">1-to-1 guidance</strong><span className="mt-1 block text-[11px] text-slate-300">Personal attention</span></div>
            </div>
          </div>

          <SubjectContactCard subject={subjectName} settings={settings} />
        </div>
      </div>
    </section>

    {matchingSpecialists.length > 0 && <section className="relative overflow-hidden border-y border-indigo-100 bg-gradient-to-b from-white via-indigo-50/50 to-slate-50">
      <div className="pointer-events-none absolute -left-24 top-16 h-64 w-64 rounded-full bg-violet-200/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-indigo-200/25 blur-3xl" aria-hidden="true" />
      <div className="gw-section gw-wrap relative">
        <div className="rounded-[1.75rem] border border-white/80 bg-white/85 p-5 shadow-[0_24px_70px_-42px_rgba(79,70,229,.45)] ring-1 ring-indigo-100/70 backdrop-blur sm:p-7 lg:flex lg:items-end lg:justify-between lg:gap-8">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-[.16em] text-indigo-700"><span className="text-sm" aria-hidden="true">{subject.icon || "✦"}</span> Subject specialists</span>
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">{matchingSpecialists.length} {matchingSpecialists.length === 1 ? "profile" : "profiles"} listed</span>
            </div>
            <h2 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-3xl">Teachers who specialize in <span className="text-indigo-600">{subjectName}</span></h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">Review subject-focused tutor profiles selected by our team. Share the learner&apos;s requirements and we&apos;ll help confirm the most suitable tutor and current availability.</p>
          </div>
          <Link to={`/contact?role=student&subject=${encodeURIComponent(subjectName)}`} className="mt-5 inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:bg-indigo-700 lg:mt-0">Share requirements <span aria-hidden="true">↗</span></Link>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:mt-8 lg:grid-cols-3 lg:gap-6">{matchingSpecialists.map((profile) => <TeacherCard key={profile._id} profile={profile} />)}</div>
      </div>
    </section>}
  </>;
}
