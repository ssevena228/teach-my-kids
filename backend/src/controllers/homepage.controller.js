import mongoose from "mongoose";
import { Enquiry, Homepage } from "../models/homepage.model.js";
import { createAdminNotification } from "../services/notification.service.js";

const emptyContent = { serviceAreas: [], testimonials: [], policies: {} };
const reviewFields = ["name", "classGrade", "review", "location", "rating", "consentConfirmed", "isPublished"];
const enquiryFields = ["classGrade", "subject", "location", "tuitionMode", "contactNumber", "preferredTiming", "tutorId", "contactConsent"];

const ensureDatabase = (res) => {
  if (mongoose.connection.readyState === 1) return true;
  res.status(503).json({
    success: false,
    message: "Service is temporarily unavailable. Please try again or contact our team.",
  });
  return false;
};

const pick = (body, fields) => Object.fromEntries(
  fields.filter((key) => body?.[key] !== undefined).map((key) => [key, body[key]]),
);

const reviewPayload = (body) => pick(body, reviewFields);

const validatePublication = (review, res) => {
  if (review.isPublished && !review.consentConfirmed) {
    res.status(400).json({ success: false, message: "Confirm parent permission before publishing a review." });
    return false;
  }
  return true;
};

export const getHomepage = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;

  try {
    const content = await Homepage.findOne({ key: "homepage" }).lean();
    const publicContent = content
      ? {
          serviceAreas: content.serviceAreas,
          policies: content.policies,
          testimonials: content.testimonials
            .filter((review) => review.isPublished && review.consentConfirmed)
            .map(({ name, classGrade, review, location, rating, _id }) => ({
              name,
              classGrade,
              review,
              location,
              rating,
              _id,
            })),
        }
      : emptyContent;
    return res.json({ success: true, content: publicContent });
  } catch (error) {
    return next(error);
  }
};

export const createEnquiry = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (req.body?.contactConsent !== true) {
    return res.status(400).json({
      success: false,
      message: "Please agree to be contacted about your tuition request.",
    });
  }

  const payload = pick(req.body, enquiryFields);
  if (payload.tutorId && !mongoose.isValidObjectId(payload.tutorId)) {
    return res.status(400).json({ success: false, message: "The selected tutor is invalid." });
  }

  try {
    const enquiry = await Enquiry.create(payload);
    await createAdminNotification({
      type: "homepage_enquiry",
      title: "New quick enquiry",
      message: `${enquiry.classGrade} · ${enquiry.subject} · ${enquiry.location}`,
      link: "/admin/queries",
      entityId: enquiry._id,
    });
    return res.status(201).json({
      success: true,
      message: "Request received! Our team will contact you to discuss a suitable tutor.",
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminHomepage = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;

  try {
    const content = await Homepage.findOne({ key: "homepage" }).lean();
    return res.json({ success: true, content: content || emptyContent });
  } catch (error) {
    return next(error);
  }
};

export const listReviews = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;

  try {
    const content = await Homepage.findOne({ key: "homepage" }).select("testimonials").lean();
    return res.json({ success: true, reviews: content?.testimonials || [] });
  } catch (error) {
    return next(error);
  }
};

export const createReview = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const payload = reviewPayload(req.body);
  if (!validatePublication(payload, res)) return;

  try {
    let content = await Homepage.findOne({ key: "homepage" });
    if (!content) content = new Homepage({ key: "homepage" });
    if (content.testimonials.length >= 100) {
      return res.status(400).json({ success: false, message: "A maximum of 100 reviews can be added." });
    }
    content.testimonials.push(payload);
    await content.save();
    return res.status(201).json({
      success: true,
      review: content.testimonials.at(-1),
      message: "Review added successfully.",
    });
  } catch (error) {
    return next(error);
  }
};

export const updateReview = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "The selected review is invalid." });
  }

  try {
    const content = await Homepage.findOne({ key: "homepage" });
    const review = content?.testimonials.id(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: "Review not found." });

    const payload = reviewPayload(req.body);
    if (!validatePublication({ ...review.toObject(), ...payload }, res)) return;
    review.set(payload);
    await content.save();
    return res.json({ success: true, review, message: "Review updated successfully." });
  } catch (error) {
    return next(error);
  }
};

export const deleteReview = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "The selected review is invalid." });
  }

  try {
    const content = await Homepage.findOne({ key: "homepage" });
    const review = content?.testimonials.id(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: "Review not found." });
    review.deleteOne();
    await content.save();
    return res.json({ success: true, message: "Review deleted." });
  } catch (error) {
    return next(error);
  }
};

export const updateHomepage = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const { serviceAreas, testimonials, policies } = req.body || {};
  const invalidAreas = !Array.isArray(serviceAreas)
    || serviceAreas.length > 100
    || serviceAreas.some((area) => typeof area !== "string" || !area.trim() || area.length > 100);

  if (invalidAreas || !Array.isArray(testimonials) || testimonials.length > 100 || !policies || typeof policies !== "object") {
    return res.status(400).json({
      success: false,
      message: "Please check service areas, testimonials and policies (maximum 100 list items).",
    });
  }
  if (testimonials.some((review) => review.isPublished && !review.consentConfirmed)) {
    return res.status(400).json({ success: false, message: "Confirm parent permission before publishing a review." });
  }

  try {
    const content = await Homepage.findOneAndUpdate(
      { key: "homepage" },
      {
        $set: {
          serviceAreas: [...new Set(serviceAreas.map((area) => area.trim()))],
          testimonials,
          policies,
        },
      },
      { upsert: true, new: true, runValidators: true },
    );
    return res.json({ success: true, content, message: "Homepage content saved." });
  } catch (error) {
    return next(error);
  }
};

export const listEnquiries = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const page = Math.min(10000, Math.max(1, Number.parseInt(req.query.page, 10) || 1));
  const limit = 30;

  try {
    const [enquiries, total] = await Promise.all([
      Enquiry.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Enquiry.countDocuments(),
    ]);
    return res.json({
      success: true,
      enquiries,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      // Retain the original fields while clients migrate to pagination.
      total,
      page,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateEnquiryStatus = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "The selected enquiry is invalid." });
  }
  if (!["new", "contacted", "matched", "closed"].includes(req.body?.status)) {
    return res.status(400).json({ success: false, message: "Invalid enquiry status." });
  }

  try {
    const enquiry = await Enquiry.findByIdAndUpdate(
      req.params.id,
      { $set: { status: req.body.status } },
      { new: true, runValidators: true },
    );
    if (!enquiry) return res.status(404).json({ success: false, message: "Enquiry not found." });
    return res.json({ success: true, enquiry });
  } catch (error) {
    return next(error);
  }
};
