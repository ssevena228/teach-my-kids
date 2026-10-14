import mongoose from "mongoose";
import { AboutPage, defaultAboutPage } from "../models/about-page.model.js";

const ensureDatabase = (res) => {
  if (mongoose.connection.readyState === 1) return true;
  res.status(503).json({ success: false, message: "Service is temporarily unavailable. Please try again shortly." });
  return false;
};

const contentFrom = (document) => ({
  isPublished: document.isPublished,
  hero: document.hero,
  story: document.story,
  mission: document.mission,
  vision: document.vision,
  stats: document.stats,
  values: document.values,
  cta: document.cta,
});

const trimmed = (value) => typeof value === "string" ? value.trim() : "";
const normalizePayload = (body = {}) => ({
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

const payloadIsComplete = (content) => {
  const sections = [content.hero.eyebrow, content.hero.title, content.hero.description, content.story.title,
    ...content.story.paragraphs, content.mission.title, content.mission.text, content.vision.title, content.vision.text,
    content.cta.title, content.cta.description, content.cta.buttonLabel, content.cta.buttonLink];
  return sections.every(Boolean)
    && content.story.paragraphs.length <= 6
    && content.stats.length <= 6
    && content.values.length <= 6
    && content.stats.every((item) => item.value && item.label)
    && content.values.every((item) => item.icon && item.title && item.description)
    && /^\/(?!\/)/.test(content.cta.buttonLink);
};

export const getPublicAboutPage = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const document = await AboutPage.findOne({ key: "about" }).lean();
    const content = document ? contentFrom(document) : defaultAboutPage();
    if (!content.isPublished) return res.json({ success: true, published: false, content: null });
    return res.json({ success: true, published: true, content });
  } catch (error) {
    return next(error);
  }
};

export const getAdminAboutPage = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  try {
    const document = await AboutPage.findOne({ key: "about" }).lean();
    return res.json({ success: true, content: document ? contentFrom(document) : defaultAboutPage() });
  } catch (error) {
    return next(error);
  }
};

export const updateAboutPage = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const content = normalizePayload(req.body);
  if (!payloadIsComplete(content)) {
    return res.status(400).json({ success: false, message: "Complete all required About Us fields. Lists can contain up to 6 items and the button link must start with /." });
  }
  try {
    const document = await AboutPage.findOneAndUpdate(
      { key: "about" },
      { $set: content, $setOnInsert: { key: "about" } },
      { upsert: true, new: true, runValidators: true },
    );
    return res.json({ success: true, content: contentFrom(document), message: "About Us page saved successfully." });
  } catch (error) {
    return next(error);
  }
};
