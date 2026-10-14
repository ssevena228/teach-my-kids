import { useEffect, useState } from "react";
import { getAdminAboutPage, updateAboutPage } from "../../features/about/api.js";
import { getApiError } from "../../services/api.js";

const emptyContent = {
  isPublished: true,
  hero: { eyebrow: "", title: "", description: "" },
  story: { title: "", paragraphs: [""] },
  mission: { title: "", text: "" },
  vision: { title: "", text: "" },
  stats: [],
  values: [],
  cta: { title: "", description: "", buttonLabel: "", buttonLink: "/contact?role=student" },
};

const Section = ({ number, title, description, children }) => <section className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
  <div className="flex gap-4 border-b border-slate-100 px-5 py-5 sm:px-6"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-xs font-black text-indigo-700">{number}</span><div><h2 className="font-bold text-slate-950">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div></div>
  <div className="p-5 sm:p-6">{children}</div>
</section>;

const Field = ({ label, hint, children }) => <label className="gw-label">{label}{children}{hint && <span className="mt-1.5 block text-[11px] font-normal leading-4 text-slate-400">{hint}</span>}</label>;
const RemoveButton = ({ label, onClick }) => <button type="button" onClick={onClick} aria-label={label} title={label} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-sm font-bold text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600">✕</button>;

const AboutUs = () => {
  const [content, setContent] = useState(emptyContent);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", message: "" });

  useEffect(() => {
    let active = true;
    getAdminAboutPage()
      .then(({ data }) => { if (active && data.content) setContent(data.content); })
      .catch((error) => { if (active) setNotice({ type: "error", message: getApiError(error, "Unable to load About Us content.") }); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const updateSection = (section, field, value) => setContent((current) => ({ ...current, [section]: { ...current[section], [field]: value } }));
  const updateItem = (section, index, field, value) => setContent((current) => section === "story"
    ? { ...current, story: { ...current.story, paragraphs: current.story.paragraphs.map((item, itemIndex) => itemIndex === index ? value : item) } }
    : { ...current, [section]: current[section].map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item) });
  const removeItem = (section, index) => setContent((current) => ({ ...current, [section]: current[section].filter((_, itemIndex) => itemIndex !== index) }));
  const addItem = (section, item) => setContent((current) => ({ ...current, [section]: [...current[section], item] }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice({ type: "", message: "" });
    try {
      const { data } = await updateAboutPage(content);
      setContent(data.content);
      setNotice({ type: "success", message: data.message });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error, "Unable to save the About Us page.") });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="grid min-h-[50vh] place-items-center" role="status"><span className="text-sm font-semibold text-slate-500">Loading About Us editor…</span></div>;

  return <form onSubmit={save} className="space-y-6 pb-5">
    <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-5 text-white shadow-sm sm:p-8">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-300">Website content</p><h1 className="mt-2 text-2xl font-black sm:text-3xl">About Us page</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100/80">Edit the page using safe structured fields. The public design updates automatically after you save.</p></div><a href="/about" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold transition hover:bg-white/20">View public page <span className="ml-2" aria-hidden="true">↗</span></a></div>
      <div className="mt-7 flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[.06] p-4 sm:flex-row sm:items-center sm:justify-between"><div><strong className="block text-sm">Public page status</strong><span className="mt-1 block text-xs text-indigo-200">{content.isPublished ? "Visitors can see this page." : "Visitors see an update notice."}</span></div><label className="flex cursor-pointer items-center gap-3"><span className={`text-xs font-bold ${content.isPublished ? "text-emerald-300" : "text-amber-300"}`}>{content.isPublished ? "Published" : "Hidden"}</span><input type="checkbox" className="peer sr-only" checked={content.isPublished} onChange={(event) => setContent((current) => ({ ...current, isPublished: event.target.checked }))} /><span className="relative h-7 w-12 rounded-full bg-slate-600 transition peer-checked:bg-emerald-500 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" aria-hidden="true" /></label></div>
    </section>

    {notice.message && <div role="status" className={`rounded-xl border p-4 text-sm font-medium ${notice.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{notice.message}</div>}

    <div>
      <div className="space-y-6">
        <Section number="01" title="Hero section" description="The first message visitors see at the top of the page."><div className="grid gap-5"><Field label="Small label *" hint="Short category text displayed above the heading."><input required maxLength={60} className="gw-input" value={content.hero.eyebrow} onChange={(event) => updateSection("hero", "eyebrow", event.target.value)} placeholder="About Grow Wing" /></Field><Field label="Main heading *"><textarea required rows={3} maxLength={160} className="gw-input resize-y" value={content.hero.title} onChange={(event) => updateSection("hero", "title", event.target.value)} /></Field><Field label="Introduction *"><textarea required rows={4} maxLength={700} className="gw-input resize-y" value={content.hero.description} onChange={(event) => updateSection("hero", "description", event.target.value)} /></Field></div></Section>

        <Section number="02" title="Our story" description="Explain who you are and why Grow Wing exists."><div className="space-y-5"><Field label="Story heading *"><input required maxLength={120} className="gw-input" value={content.story.title} onChange={(event) => updateSection("story", "title", event.target.value)} /></Field><div className="space-y-3"><div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-700">Story paragraphs *</span><span className="text-[11px] text-slate-400">Up to 6</span></div>{content.story.paragraphs.map((paragraph, index) => <div key={index} className="flex items-start gap-2"><textarea required rows={3} maxLength={1200} aria-label={`Story paragraph ${index + 1}`} className="gw-input resize-y" value={paragraph} onChange={(event) => updateItem("story", index, null, event.target.value)} />{content.story.paragraphs.length > 1 && <RemoveButton label={`Remove story paragraph ${index + 1}`} onClick={() => setContent((current) => ({ ...current, story: { ...current.story, paragraphs: current.story.paragraphs.filter((_, itemIndex) => itemIndex !== index) } }))} />}</div>)}{content.story.paragraphs.length < 6 && <button type="button" onClick={() => setContent((current) => ({ ...current, story: { ...current.story, paragraphs: [...current.story.paragraphs, ""] } }))} className="text-xs font-bold text-indigo-600 hover:text-indigo-800">+ Add paragraph</button>}</div></div></Section>

        <Section number="03" title="Mission and vision" description="State what you do today and the future you are working toward."><div className="grid gap-5 lg:grid-cols-2">{[["mission", "Mission"], ["vision", "Vision"]].map(([key, label]) => <div key={key} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4"><Field label={`${label} heading *`}><input required maxLength={120} className="gw-input bg-white" value={content[key].title} onChange={(event) => updateSection(key, "title", event.target.value)} /></Field><Field label={`${label} text *`}><textarea required rows={5} maxLength={1200} className="gw-input resize-y bg-white" value={content[key].text} onChange={(event) => updateSection(key, "text", event.target.value)} /></Field></div>)}</div></Section>

        <Section number="04" title="Key statistics" description="Add short trust indicators. You can use numbers, percentages, or brief values."><div className="space-y-3">{content.stats.map((item, index) => <div key={index} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-[.45fr_1fr_auto]"><Field label="Value *"><input required maxLength={30} className="gw-input bg-white" value={item.value} onChange={(event) => updateItem("stats", index, "value", event.target.value)} placeholder="100%" /></Field><Field label="Label *"><input required maxLength={80} className="gw-input bg-white" value={item.label} onChange={(event) => updateItem("stats", index, "label", event.target.value)} placeholder="Home tuition focused" /></Field><div className="pt-6"><RemoveButton label={`Remove statistic ${index + 1}`} onClick={() => removeItem("stats", index)} /></div></div>)}{content.stats.length < 6 && <button type="button" onClick={() => addItem("stats", { value: "", label: "" })} className="rounded-xl border border-dashed border-indigo-300 px-4 py-3 text-xs font-bold text-indigo-700 hover:bg-indigo-50">+ Add statistic</button>}</div></Section>

        <Section number="05" title="Core values" description="Show the principles that guide your service."><div className="space-y-3">{content.values.map((item, index) => <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="flex items-start gap-3"><div className="grid flex-1 gap-4 sm:grid-cols-[100px_1fr]"><Field label="Icon *" hint="Use one simple symbol."><input required maxLength={8} className="gw-input bg-white text-center text-lg" value={item.icon} onChange={(event) => updateItem("values", index, "icon", event.target.value)} /></Field><Field label="Title *"><input required maxLength={80} className="gw-input bg-white" value={item.title} onChange={(event) => updateItem("values", index, "title", event.target.value)} /></Field></div><div className="pt-6"><RemoveButton label={`Remove value ${index + 1}`} onClick={() => removeItem("values", index)} /></div></div><div className="mt-4"><Field label="Description *"><textarea required rows={3} maxLength={400} className="gw-input resize-y bg-white" value={item.description} onChange={(event) => updateItem("values", index, "description", event.target.value)} /></Field></div></div>)}{content.values.length < 6 && <button type="button" onClick={() => addItem("values", { icon: "✦", title: "", description: "" })} className="rounded-xl border border-dashed border-indigo-300 px-4 py-3 text-xs font-bold text-indigo-700 hover:bg-indigo-50">+ Add value</button>}</div></Section>

        <Section number="06" title="Call to action" description="Invite visitors to take the next step at the end of the page."><div className="grid gap-5 sm:grid-cols-2"><div className="sm:col-span-2"><Field label="CTA heading *"><input required maxLength={120} className="gw-input" value={content.cta.title} onChange={(event) => updateSection("cta", "title", event.target.value)} /></Field></div><div className="sm:col-span-2"><Field label="CTA description *"><textarea required rows={3} maxLength={500} className="gw-input resize-y" value={content.cta.description} onChange={(event) => updateSection("cta", "description", event.target.value)} /></Field></div><Field label="Button label *"><input required maxLength={50} className="gw-input" value={content.cta.buttonLabel} onChange={(event) => updateSection("cta", "buttonLabel", event.target.value)} /></Field><Field label="Button link *" hint="Use an internal path beginning with /, such as /contact."><input required maxLength={200} pattern="/(?!/).*" className="gw-input" value={content.cta.buttonLink} onChange={(event) => updateSection("cta", "buttonLink", event.target.value)} /></Field></div></Section>
      </div>

    </div>

    <div className="sticky bottom-3 z-20 flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xl shadow-slate-900/10 backdrop-blur"><div className="hidden sm:block"><strong className="block text-sm text-slate-900">Ready to update?</strong><span className="text-xs text-slate-500">Changes appear publicly after saving.</span></div><button type="submit" disabled={saving} className="gw-button ml-auto min-w-40 disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Saving…" : "Save About Us"}</button></div>
  </form>;
};

export default AboutUs;
