import { Router } from "express";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { Homepage, Enquiry } from "../models/homepage.model.js";
import { createAdminNotification } from "../services/notification.service.js";

const router = Router();
const database = (req, res, next) => mongoose.connection.readyState === 1 ? next() : res.status(503).json({ message: "Service is temporarily unavailable. Please try again or contact our team." });
const empty = { serviceAreas: [], testimonials: [], policies: {} };
const reviewFields = ["name", "classGrade", "review", "location", "rating", "consentConfirmed", "isPublished"];
const reviewPayload = (body) => Object.fromEntries(reviewFields.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));
const validatePublication = (review, res) => {
  if (review.isPublished && !review.consentConfirmed) {
    res.status(400).json({ message: "Confirm parent permission before publishing a review." });
    return false;
  }
  return true;
};
router.get("/", database, async (req, res, next) => {
  try {
    const content = await Homepage.findOne({ key: "homepage" }).lean();
    res.json({ content: content ? { serviceAreas: content.serviceAreas, policies: content.policies, testimonials: content.testimonials.filter((review) => review.isPublished && review.consentConfirmed).map(({ name, classGrade, review, location, rating, _id }) => ({ name, classGrade, review, location, rating, _id })) } : empty });
  } catch (error) { next(error); }
});
router.post("/enquiries", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Too many requests. Please try again later." } }), database, async (req, res, next) => {
  try {
    if (req.body.contactConsent !== true) return res.status(400).json({ message: "Please agree to be contacted about your tuition request." });
    const allowed = ["classGrade", "subject", "location", "tuitionMode", "contactNumber", "preferredTiming", "tutorId", "contactConsent"];
    const enquiry = await Enquiry.create(Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]])));
    await createAdminNotification({ type: "homepage_enquiry", title: "New quick enquiry", message: `${enquiry.classGrade} · ${enquiry.subject} · ${enquiry.location}`, link: "/admin/queries", entityId: enquiry._id });
    res.status(201).json({ message: "Request received! Our team will contact you to discuss a suitable tutor." });
  } catch (error) { next(error); }
});
router.use(requireAdmin, database);
router.get("/admin", async (req, res, next) => {
  try { res.json({ content: await Homepage.findOne({ key: "homepage" }).lean() || empty }); } catch (error) { next(error); }
});
router.get("/admin/reviews", async (req, res, next) => {
  try {
    const content = await Homepage.findOne({ key: "homepage" }).select("testimonials").lean();
    res.json({ reviews: content?.testimonials || [] });
  } catch (error) { next(error); }
});
router.post("/admin/reviews", async (req, res, next) => {
  try {
    const payload = reviewPayload(req.body);
    if (!validatePublication(payload, res)) return;
    let content = await Homepage.findOne({ key: "homepage" });
    if (!content) content = new Homepage({ key: "homepage" });
    if (content.testimonials.length >= 100) return res.status(400).json({ message: "A maximum of 100 reviews can be added." });
    content.testimonials.push(payload);
    await content.save();
    res.status(201).json({ review: content.testimonials.at(-1), message: "Review added successfully." });
  } catch (error) { next(error); }
});
router.patch("/admin/reviews/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "The selected review is invalid." });
    const content = await Homepage.findOne({ key: "homepage" });
    const review = content?.testimonials.id(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found." });
    const payload = reviewPayload(req.body);
    const nextReview = { ...review.toObject(), ...payload };
    if (!validatePublication(nextReview, res)) return;
    review.set(payload);
    await content.save();
    res.json({ review, message: "Review updated successfully." });
  } catch (error) { next(error); }
});
router.delete("/admin/reviews/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "The selected review is invalid." });
    const content = await Homepage.findOne({ key: "homepage" });
    const review = content?.testimonials.id(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found." });
    review.deleteOne();
    await content.save();
    res.json({ message: "Review deleted." });
  } catch (error) { next(error); }
});
router.put("/admin", async (req, res, next) => {
  try {
    const { serviceAreas, testimonials, policies } = req.body;
    if (!Array.isArray(serviceAreas) || serviceAreas.length > 100 || serviceAreas.some((area) => typeof area !== "string" || !area.trim() || area.length > 100) || !Array.isArray(testimonials) || testimonials.length > 100) return res.status(400).json({ message: "Please check service areas and testimonials (maximum 100 each)." });
    if (testimonials.some((review) => review.isPublished && !review.consentConfirmed)) return res.status(400).json({ message: "Confirm parent permission before publishing a review." });
    const content = await Homepage.findOneAndUpdate({ key: "homepage" }, { $set: { serviceAreas: [...new Set(serviceAreas.map((area) => area.trim()))], testimonials, policies } }, { upsert: true, new: true, runValidators: true });
    res.json({ content, message: "Homepage content saved." });
  } catch (error) { next(error); }
});
router.get("/enquiries", async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const [enquiries, total] = await Promise.all([Enquiry.find().sort({ createdAt: -1 }).skip((page - 1) * 30).limit(30).lean(), Enquiry.countDocuments()]);
    res.json({ enquiries, total, page });
  } catch (error) { next(error); }
});
router.patch("/enquiries/:id", async (req, res, next) => {
  try {
    if (!["new", "contacted", "matched", "closed"].includes(req.body.status)) return res.status(400).json({ message: "Invalid enquiry status." });
    const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status } }, { new: true, runValidators: true });
    if (!enquiry) return res.status(404).json({ message: "Enquiry not found." });
    res.json({ enquiry });
  } catch (error) { next(error); }
});
export default router;
