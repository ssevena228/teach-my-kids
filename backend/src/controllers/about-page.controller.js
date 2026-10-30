import { defaultAboutPage, getAboutPageRecord, saveAboutPage } from "../models/about-page.model.js";
import { isDatabaseReady } from "../config/db.js";
import { getOrSetCache, invalidateCache } from "../services/cache.service.js";
import { PUBLIC_CACHE_KEYS, PUBLIC_CACHE_TTL_SECONDS } from "../services/public-cache.js";

const ensureDatabase = (res) => {
  if (isDatabaseReady()) return true;
  res.status(503).json({ success: false, message: "Service is temporarily unavailable. Please try again shortly." });
  return false;
};

const contentFrom = (document) => ({ isPublished: document.isPublished, hero: document.hero, story: document.story,
  mission: document.mission, vision: document.vision, stats: document.stats, values: document.values, cta: document.cta });

const trimmed = (value) => typeof value === "string" ? value.trim() : "";
export const normalizeAboutPagePayload = (body = {}) => ({
  isPublished: body.isPublished !== false,
  hero: {
    eyebrow: trimmed(body.hero?.eyebrow),
    title: trimmed(body.hero?.title),
    description: trimmed(body.hero?.description),
  },
  story: {
    title: trimmed(body.story?.title),
    paragraphs: Array.isArray(body.story?.paragraphs) ? body.story.paragraphs.map(trimmed).filter(Boolean) : [],
  },
  mission: { title: trimmed(body.mission?.title), text: trimmed(body.mission?.text) },
  vision: { title: trimmed(body.vision?.title), text: trimmed(body.vision?.text) },
  stats: Array.isArray(body.stats) ? body.stats.map((item) => ({ value: trimmed(item?.value), label: trimmed(item?.label) })) : [],
  values: Array.isArray(body.values) ? body.values.map((item) => ({ icon: trimmed(item?.icon), title: trimmed(item?.title), description: trimmed(item?.description) })) : [],
  cta: {
    title: trimmed(body.cta?.title),
    description: trimmed(body.cta?.description),
    buttonLabel: trimmed(body.cta?.buttonLabel),
    buttonLink: trimmed(body.cta?.buttonLink),
  },
});

export const aboutPagePayloadIsComplete = (content) => {
  const sections = [content.hero.eyebrow, content.hero.title, content.hero.description, content.story.title,
    ...content.story.paragraphs, content.mission.title, content.mission.text, content.vision.title, content.vision.text,
    content.cta.title, content.cta.description, content.cta.buttonLabel, content.cta.buttonLink];
  return sections.every(Boolean)
    && content.story.paragraphs.length <= 6
    && content.hero.eyebrow.length <= 60
    && content.hero.title.length <= 160
    && content.hero.description.length <= 700
    && content.story.title.length <= 120
    && content.story.paragraphs.every((paragraph) => paragraph.length <= 1200)
    && content.mission.title.length <= 120
    && content.mission.text.length <= 1200
    && content.vision.title.length <= 120
    && content.vision.text.length <= 1200
    && content.stats.length <= 6
    && content.values.length <= 6
    && content.stats.every((item) => item.value && item.value.length <= 30 && item.label && item.label.length <= 80)
    && content.values.every((item) => item.icon && item.icon.length <= 8 && item.title && item.title.length <= 80 && item.description && item.description.length <= 400)
    && content.cta.title.length <= 120
    && content.cta.description.length <= 500
    && content.cta.buttonLabel.length <= 50
    && content.cta.buttonLink.length <= 200
    && /^\/(?!\/)/.test(content.cta.buttonLink);
};

export const getPublicAboutPage = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const result = await getOrSetCache(
      PUBLIC_CACHE_KEYS.aboutPage,
      PUBLIC_CACHE_TTL_SECONDS.aboutPage,
      async () => {
        const document = await getAboutPageRecord();
        const content = document ? contentFrom(document) : defaultAboutPage();
        return content.isPublished
          ? { published: true, content }
          : { published: false, content: null };
      },
    );
    return res.json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
};

export const getAdminAboutPage = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const document = await getAboutPageRecord();
    return res.json({ success: true, content: document ? contentFrom(document) : defaultAboutPage() });
  } catch (error) {
    return next(error);
  }
};

export const updateAboutPage = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const content = normalizeAboutPagePayload(req.body);
  if (!aboutPagePayloadIsComplete(content)) {
    return res.status(400).json({ success: false, message: "Complete all required About Us fields. Lists can contain up to 6 items and the button link must start with /." });
  }
  try {
    const document = await saveAboutPage(content);
    await invalidateCache(PUBLIC_CACHE_KEYS.aboutPage);
    return res.json({ success: true, content: contentFrom(document), message: "About Us page saved successfully." });
  } catch (error) {
    return next(error);
  }
};
