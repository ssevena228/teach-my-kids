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

const editorSections = [["01", "Hero section"], ["02", "Our story"], ["03", "Mission and vision"], ["04", "Key statistics"], ["05", "Core values"], ["06", "Call to action"]];

const Section = ({ number, title, description, children }) => <section id={`about-section-${number}`} aria-labelledby={`about-heading-${number}`} className="min-w-0 scroll-mt-24 rounded-2xl border border-slate-200 bg-white shadow-sm">
  <div className="flex gap-3 border-b border-slate-100 p-4 sm:px-6 sm:py-5"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-xs font-black text-indigo-700">{number}</span><div><h2 id={`about-heading-${number}`} className="font-bold text-slate-950">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div></div>
  <div className="p-4 sm:p-6">{children}</div>
</section>;

const Field = ({ label, hint, children }) => <label className="gw-label">{label}{children}{hint && <span className="mt-1.5 block text-[11px] font-normal leading-4 text-slate-400">{hint}</span>}</label>;
const RemoveButton = ({ label, onClick }) => <button type="button" onClick={onClick} aria-label={label} title={label} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-sm font-bold text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600">✕</button>;

const AboutUs = () => {
  const [content, setContent] = useState(emptyContent);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedContent, setSavedContent] = useState(null);
  const hasChanges = savedContent !== null && JSON.stringify(content) !== savedContent;
  const [notice, setNotice] = useState({ type: "", message: "" });

  useEffect(() => {
    let active = true;
    getAdminAboutPage()
      .then(({ data }) => { if (active && data.content) { setContent(data.content); setSavedContent(JSON.stringify(data.content)); } })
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
    if (savedContent === null || !hasChanges) return;
    setSaving(true);
    setNotice({ type: "", message: "" });
    try {
      const { data } = await updateAboutPage(content);
      setContent(data.content);
      setSavedContent(JSON.stringify(data.content));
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
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-indigo-600">Website content / About</p><h1 className="mt-2 text-2xl font-bold text-slate-950">About Us page</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Tell your story, share your purpose, and help families get to know you.</p></div>
        <a href="/about" target="_blank" rel="noreferrer" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">View public page <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
      </div>
      <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
        <div><strong className="block text-xs font-semibold text-slate-700">Page visibility</strong><p className="mt-1 text-xs leading-5 text-slate-500">{content.isPublished ? "Show the About Us page to visitors." : "Show an update notice instead of the page."} Save to apply changes.</p></div>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 self-start"><span className={`text-xs font-semibold ${content.isPublished ? "text-emerald-700" : "text-amber-700"}`}>{content.isPublished ? "Published" : "Hidden"}</span><input type="checkbox" aria-label="Publish About Us page" disabled={saving || savedContent === null} className="peer sr-only" checked={content.isPublished} onChange={(event) => setContent((current) => ({ ...current, isPublished: event.target.checked }))} /><span className="relative h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-400 peer-focus-visible:ring-offset-2 peer-disabled:opacity-50 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" aria-hidden="true" /></label>
      </div>
    </section>

    {notice.message && <div role="status" className={`rounded-xl border p-4 text-sm font-medium ${notice.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{notice.message}</div>}

    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[210px_minmax(0,1fr)]">
      <nav aria-label="About Us editor sections" className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm xl:sticky xl:top-24">
        <p className="px-2 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Page sections</p>
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 xl:grid-cols-1">{editorSections.map(([number, title]) => <a key={number} href={`#about-section-${number}`} className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-500"><span className="text-[10px] font-semibold text-indigo-400">{number}</span>{title}</a>)}</div>
        <p className="hidden border-t border-slate-100 px-2 pt-3 text-xs leading-5 text-slate-400 xl:block">Fields marked with * are required. Changes go live after saving.</p>
      </nav>
      <fieldset aria-label="About Us content" disabled={saving || savedContent === null} className="min-w-0 space-y-5 disabled:opacity-70">
        <Section number="01" title="Hero section" description="The first message visitors see at the top of the page."><div className="grid gap-5"><Field label="Small label *" hint="Short category text displayed above the heading."><input required maxLength={60} className="gw-input" value={content.hero.eyebrow} onChange={(event) => updateSection("hero", "eyebrow", event.target.value)} placeholder="About your brand" /></Field><Field label="Main heading *"><textarea required rows={3} maxLength={160} className="gw-input resize-y" value={content.hero.title} onChange={(event) => updateSection("hero", "title", event.target.value)} /></Field><Field label="Introduction *"><textarea required rows={4} maxLength={700} className="gw-input resize-y" value={content.hero.description} onChange={(event) => updateSection("hero", "description", event.target.value)} /></Field></div></Section>

        <Section number="02" title="Our story" description="Explain who you are and why your organisation exists."><div className="space-y-5"><Field label="Story heading *"><input required maxLength={120} className="gw-input" value={content.story.title} onChange={(event) => updateSection("story", "title", event.target.value)} /></Field><div className="space-y-3"><div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-700">Story paragraphs *</span><span className="text-[11px] text-slate-400">Up to 6</span></div>{content.story.paragraphs.map((paragraph, index) => <div key={index} className="flex items-start gap-2"><textarea required rows={3} maxLength={1200} aria-label={`Story paragraph ${index + 1}`} className="gw-input resize-y" value={paragraph} onChange={(event) => updateItem("story", index, null, event.target.value)} />{content.story.paragraphs.length > 1 && <RemoveButton label={`Remove story paragraph ${index + 1}`} onClick={() => setContent((current) => ({ ...current, story: { ...current.story, paragraphs: current.story.paragraphs.filter((_, itemIndex) => itemIndex !== index) } }))} />}</div>)}{content.story.paragraphs.length < 6 && <button type="button" onClick={() => setContent((current) => ({ ...current, story: { ...current.story, paragraphs: [...current.story.paragraphs, ""] } }))} className="text-xs font-bold text-indigo-600 hover:text-indigo-800">+ Add paragraph</button>}</div></div></Section>

        <Section number="03" title="Mission and vision" description="State what you do today and the future you are working toward."><div className="grid gap-5 lg:grid-cols-2">{[["mission", "Mission"], ["vision", "Vision"]].map(([key, label]) => <div key={key} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4"><Field label={`${label} heading *`}><input required maxLength={120} className="gw-input bg-white" value={content[key].title} onChange={(event) => updateSection(key, "title", event.target.value)} /></Field><Field label={`${label} text *`}><textarea required rows={5} maxLength={1200} className="gw-input resize-y bg-white" value={content[key].text} onChange={(event) => updateSection(key, "text", event.target.value)} /></Field></div>)}</div></Section>

        <Section number="04" title="Key statistics" description="Add short trust indicators. You can use numbers, percentages, or brief values."><div className="space-y-3">{content.stats.map((item, index) => <div key={index} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-[.45fr_1fr_auto]"><Field label="Value *"><input required maxLength={30} className="gw-input bg-white" value={item.value} onChange={(event) => updateItem("stats", index, "value", event.target.value)} placeholder="100%" /></Field><Field label="Label *"><input required maxLength={80} className="gw-input bg-white" value={item.label} onChange={(event) => updateItem("stats", index, "label", event.target.value)} placeholder="Home tuition focused" /></Field><div className="pt-6"><RemoveButton label={`Remove statistic ${index + 1}`} onClick={() => removeItem("stats", index)} /></div></div>)}{content.stats.length < 6 && <button type="button" onClick={() => addItem("stats", { value: "", label: "" })} className="rounded-xl border border-dashed border-indigo-300 px-4 py-3 text-xs font-bold text-indigo-700 hover:bg-indigo-50">+ Add statistic</button>}</div></Section>

        <Section number="05" title="Core values" description="Show the principles that guide your service."><div className="space-y-3">{content.values.map((item, index) => <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="flex items-start gap-3"><div className="grid min-w-0 flex-1 gap-4 sm:grid-cols-[100px_minmax(0,1fr)]"><Field label="Icon *" hint="Use one simple symbol."><input required maxLength={8} className="gw-input bg-white text-center text-lg" value={item.icon} onChange={(event) => updateItem("values", index, "icon", event.target.value)} /></Field><Field label="Title *"><input required maxLength={80} className="gw-input bg-white" value={item.title} onChange={(event) => updateItem("values", index, "title", event.target.value)} /></Field></div><div className="pt-6"><RemoveButton label={`Remove value ${index + 1}`} onClick={() => removeItem("values", index)} /></div></div><div className="mt-4"><Field label="Description *"><textarea required rows={3} maxLength={400} className="gw-input resize-y bg-white" value={item.description} onChange={(event) => updateItem("values", index, "description", event.target.value)} /></Field></div></div>)}{content.values.length < 6 && <button type="button" onClick={() => addItem("values", { icon: "✦", title: "", description: "" })} className="rounded-xl border border-dashed border-indigo-300 px-4 py-3 text-xs font-bold text-indigo-700 hover:bg-indigo-50">+ Add value</button>}</div></Section>

        <Section number="06" title="Call to action" description="Invite visitors to take the next step at the end of the page."><div className="grid gap-5 sm:grid-cols-2"><div className="sm:col-span-2"><Field label="CTA heading *"><input required maxLength={120} className="gw-input" value={content.cta.title} onChange={(event) => updateSection("cta", "title", event.target.value)} /></Field></div><div className="sm:col-span-2"><Field label="CTA description *"><textarea required rows={3} maxLength={500} className="gw-input resize-y" value={content.cta.description} onChange={(event) => updateSection("cta", "description", event.target.value)} /></Field></div><Field label="Button label *"><input required maxLength={50} className="gw-input" value={content.cta.buttonLabel} onChange={(event) => updateSection("cta", "buttonLabel", event.target.value)} /></Field><Field label="Button link *" hint="Use an internal path beginning with /, such as /contact."><input required maxLength={200} pattern="/(?!/).*" className="gw-input" value={content.cta.buttonLink} onChange={(event) => updateSection("cta", "buttonLink", event.target.value)} /></Field></div></Section>
      </fieldset>
    </div>

    <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg shadow-slate-900/10 backdrop-blur sm:p-4">
      <div role="status" className="min-w-0"><strong className={`block text-xs font-semibold ${hasChanges ? "text-amber-700" : "text-slate-700"}`}>{saving ? "Saving changes…" : savedContent === null ? "Content could not be loaded" : hasChanges ? "Unsaved changes" : "All changes saved"}</strong><span className="mt-1 hidden text-xs text-slate-500 sm:block">{savedContent === null ? "Reload the page to try again." : hasChanges ? "Save to update the public page." : content.isPublished ? "Your saved content is shown on the public page." : "The public page is currently hidden."}</span></div>
      <button type="submit" disabled={saving || !hasChanges || savedContent === null} className="ml-auto min-h-11 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm">{saving ? "Saving…" : "Save changes"}</button>
    </div>
  </form>;
};

export default AboutUs;
