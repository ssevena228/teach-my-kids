import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAboutPage } from "../../features/about/api.js";

const fallbackContent = {
  hero: { eyebrow: "About Grow Wing", title: "Personal guidance that helps every learner grow", description: "We connect families with verified, capable tutors for focused home tuition built around each student's goals." },
  story: { title: "Learning works better when it feels personal", paragraphs: ["Grow Wing was created to make finding the right home tutor simpler, safer, and more dependable for families.", "We bring students, parents, and educators together with thoughtful matching and ongoing support—so learning can move forward with confidence."] },
  mission: { title: "Our mission", text: "Make quality, one-to-one learning accessible by matching every student with a tutor who understands their needs." },
  vision: { title: "Our vision", text: "A future where every learner has the personal support and confidence to achieve more." },
  stats: [{ value: "1:1", label: "Personal attention" }, { value: "100%", label: "Home tuition focused" }, { value: "7 days", label: "Support through the week" }],
  values: [{ icon: "✓", title: "Trust first", description: "We prioritize verified information, clear communication, and dependable support." }, { icon: "◎", title: "The right match", description: "Every learner is different, so tutor selection should be thoughtful and personal." }, { icon: "↗", title: "Real progress", description: "We focus on confidence, consistency, and learning outcomes that last." }],
  cta: { title: "Ready to find the right tutor?", description: "Tell us what your child needs and our team will help you take the next step.", buttonLabel: "Find a tutor", buttonLink: "/contact?role=student" },
};

const About = () => {
  const [content, setContent] = useState(fallbackContent);
  const [published, setPublished] = useState(true);
  const [loading, setLoading] = useState(true);
  const tutorFormLink = content.cta.buttonLink === "/contact" ? "/contact?role=student" : content.cta.buttonLink;

  useEffect(() => {
    let active = true;
    getAboutPage()
      .then(({ data }) => {
        if (!active) return;
        setPublished(data.published !== false);
        if (data.content) setContent(data.content);
      })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (!published) return <main className="grid min-h-[60vh] place-items-center px-4 py-20 text-center"><div className="max-w-lg"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-2xl text-indigo-600" aria-hidden="true">✦</span><h1 className="mt-5 text-3xl font-black text-slate-950">Our story is being updated</h1><p className="mt-3 leading-7 text-slate-600">Please check back soon or contact our team if you would like to know more about us.</p><Link to="/contact" className="mt-7 inline-flex rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700">Contact us</Link></div></main>;

  return <main className={`bg-white ${loading ? "opacity-70" : "opacity-100"} transition-opacity`}>
    <section className="relative overflow-hidden border-b border-orange-100 bg-[#fffaf3]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,rgba(99,102,241,.10),transparent_34%),radial-gradient(circle_at_90%_10%,rgba(251,146,60,.11),transparent_30%)]" aria-hidden="true" />
      <div className="absolute left-[7%] top-10 h-16 w-16 rounded-full border border-indigo-200/60" aria-hidden="true" />
      <div className="absolute bottom-10 right-[5%] h-24 w-24 rounded-full border border-orange-200/70" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-18 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:py-20">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.14em] text-indigo-700 shadow-sm"><i className="h-1.5 w-1.5 rounded-full bg-indigo-500 not-italic" />{content.hero.eyebrow}</span>
          <h1 className="mt-5 max-w-2xl text-3xl font-extrabold leading-[1.18] tracking-[-.025em] text-slate-950 sm:text-4xl lg:text-[44px]">{content.hero.title}</h1>
          <p className="mt-5 max-w-xl text-[15px] leading-7 text-slate-600 sm:text-base">{content.hero.description}</p>
          <div className="mt-7 flex flex-wrap gap-3"><Link to={tutorFormLink} className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700">{content.cta.buttonLabel}<span className="ml-2" aria-hidden="true">→</span></Link><Link to="/subjects" className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700">Explore subjects</Link></div>
        </div>

        <div className="relative mx-auto w-full max-w-md pb-5 pr-3">
          <div className="absolute inset-x-3 bottom-0 top-5 rotate-2 rounded-[1.7rem] bg-indigo-600" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-2xl border border-white bg-white p-3 shadow-2xl shadow-indigo-950/10">
            <div className="relative overflow-hidden rounded-xl bg-indigo-50 px-5 pb-0 pt-5"><span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold text-indigo-700 shadow-sm">Personal learning</span><img src="/learning-together.svg" alt="Tutor supporting a student during a personal learning session" width="520" height="360" className="mx-auto mt-3 w-full max-w-sm" /></div>
            <div className="grid grid-cols-2 gap-3 px-2 py-4"><div className="border-r border-slate-100 pr-3"><span className="text-[9px] font-bold uppercase tracking-[.14em] text-slate-400">Purpose</span><strong className="mt-1 block text-xs text-slate-800">{content.mission.title}</strong></div><div className="pl-1"><span className="text-[9px] font-bold uppercase tracking-[.14em] text-slate-400">Direction</span><strong className="mt-1 block text-xs text-slate-800">{content.vision.title}</strong></div></div>
          </div>
          <div className="absolute -left-3 bottom-12 flex items-center gap-2 rounded-xl border border-emerald-100 bg-white px-3 py-2 shadow-lg"><span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700">✓</span><span className="text-[10px] font-bold text-slate-700">Thoughtful tutor matching</span></div>
        </div>
      </div>
    </section>

    {content.stats?.length > 0 && <section className="border-b border-slate-200 bg-white"><div className="mx-auto grid max-w-6xl grid-cols-2 px-4 sm:px-6 md:grid-cols-3">{content.stats.map((item, index) => <div key={`${item.label}-${index}`} className="border-slate-200 px-3 py-5 text-center even:border-l md:border-l md:first:border-l-0 sm:py-6"><strong className="block text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">{item.value}</strong><span className="mt-1 block text-[11px] font-medium uppercase tracking-[.1em] text-slate-500">{item.label}</span></div>)}</div></section>}

    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 sm:py-18 lg:grid-cols-[.8fr_1.2fr] lg:gap-16 lg:py-20">
      <div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-indigo-600">Our story</p><h2 className="mt-3 max-w-md text-2xl font-bold leading-snug tracking-tight text-slate-950 sm:text-3xl">{content.story.title}</h2><span className="mt-5 block h-1 w-12 rounded-full bg-indigo-500" aria-hidden="true" /></div>
      <div className="space-y-4 border-l-2 border-indigo-100 pl-5 sm:pl-7">{content.story.paragraphs.map((paragraph, index) => <p key={index} className="text-[15px] leading-7 text-slate-600">{paragraph}</p>)}</div>
    </section>

    <section className="border-y border-slate-200 bg-slate-50 py-14 sm:py-18"><div className="mx-auto grid max-w-6xl gap-4 px-4 sm:px-6 lg:grid-cols-2">{[content.mission, content.vision].map((section, index) => <article key={section.title} className={`relative overflow-hidden rounded-2xl border p-6 sm:p-7 ${index ? "border-orange-100 bg-[#fffaf3]" : "border-indigo-100 bg-indigo-950 text-white"}`}><span className={`absolute -bottom-8 -right-5 text-[110px] font-black leading-none ${index ? "text-orange-100" : "text-white/[.04]"}`} aria-hidden="true">{index + 1}</span><div className="relative flex items-center gap-4"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold ${index ? "bg-orange-100 text-orange-700" : "bg-white/10 text-indigo-200"}`} aria-hidden="true">{index ? "◎" : "↗"}</span><h2 className={`text-lg font-bold ${index ? "text-slate-950" : "text-white"}`}>{section.title}</h2></div><p className={`relative mt-4 max-w-lg text-sm leading-7 ${index ? "text-slate-600" : "text-indigo-100"}`}>{section.text}</p></article>)}</div></section>

    {content.values?.length > 0 && <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-indigo-600">Our principles</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">What guides our work</h2></div><p className="max-w-sm text-sm leading-6 text-slate-500">Simple principles that keep every student and family at the centre of our service.</p></div><div className="mt-8 grid gap-4 md:grid-cols-3">{content.values.map((item, index) => <article key={`${item.title}-${index}`} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-slate-900/[.06]"><span className={`absolute inset-x-0 top-0 h-1 ${index % 3 === 1 ? "bg-orange-400" : "bg-indigo-500"}`} /><div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700 transition group-hover:bg-indigo-600 group-hover:text-white" aria-hidden="true">{item.icon}</span><span className="text-xs font-bold text-slate-300">0{index + 1}</span></div><h3 className="mt-4 text-base font-bold text-slate-950">{item.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p></article>)}</div></section>}

    <section className="px-4 pb-14 sm:px-6 sm:pb-20"><div className="relative mx-auto flex max-w-6xl flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-indigo-950 px-6 py-8 text-white shadow-xl sm:px-8 lg:flex-row lg:items-center"><span className="absolute -right-12 -top-16 h-40 w-40 rounded-full bg-indigo-700/50" aria-hidden="true" /><span className="absolute right-24 top-5 h-10 w-10 rounded-full bg-orange-300/90" aria-hidden="true" /><div className="relative max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-indigo-300">Take the next step</p><h2 className="mt-2 text-xl font-bold sm:text-2xl">{content.cta.title}</h2><p className="mt-2 text-sm leading-6 text-indigo-100">{content.cta.description}</p></div><Link to={tutorFormLink} className="relative inline-flex min-h-11 shrink-0 items-center justify-center self-start rounded-lg bg-orange-300 px-5 py-2.5 text-sm font-bold text-indigo-950 shadow-sm transition hover:bg-orange-200 lg:self-auto">{content.cta.buttonLabel}<span className="ml-2" aria-hidden="true">→</span></Link></div></section>
  </main>;
};

export default About;
