import { policyError } from "../utils/policy-content.js";
import { createHomepageEnquiry, createHomepageReview, deleteHomepageReview, getHomepageRecord, listHomepageEnquiries, saveHomepageRecord, updateHomepageEnquiryStatus, updateHomepageReview } from "../models/homepage.model.js";
import { createAdminNotification } from "../services/notification.service.js";
import { isDatabaseReady } from "../config/db.js";
import { isValidId } from "../utils/database.js";
import { getOrSetCache, invalidateCache } from "../services/cache.service.js";
import { PUBLIC_CACHE_KEYS, PUBLIC_CACHE_TTL_SECONDS } from "../services/public-cache.js";

const emptyContent = { serviceAreas: [], testimonials: [], policies: {} };
const reviewFields = ["name", "classGrade", "review", "location", "rating", "consentConfirmed", "isPublished"];
const enquiryFields = ["classGrade", "subject", "location", "tuitionMode", "contactNumber", "preferredTiming", "tutorId", "contactConsent"];

const ensureDatabase = (res) => {
  if (isDatabaseReady()) return true;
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

export const normalizeReview = (body) => {
  const review = reviewPayload(body);
  return {
    name: String(review.name || "").trim(), classGrade: String(review.classGrade || "").trim(),
    review: String(review.review || "").trim(), location: String(review.location || "").trim(),
    rating: Number(review.rating), consentConfirmed: review.consentConfirmed === true || String(review.consentConfirmed) === "true",
    isPublished: review.isPublished === true || String(review.isPublished) === "true",
  };
};

export const reviewError = (review) => {
  if (!review.name || review.name.length > 100 || !review.classGrade || review.classGrade.length > 80 || !review.review || review.review.length > 1000 || review.location.length > 100) return "Please complete the review fields within their allowed lengths.";
  if (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5) return "Rating must be a whole number between 1 and 5.";
  return null;
};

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
    const publicContent = await getOrSetCache(
      PUBLIC_CACHE_KEYS.homepage,
      PUBLIC_CACHE_TTL_SECONDS.homepage,
      async () => {
        const content = await getHomepageRecord();
        return content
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
      },
    );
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
  if (payload.tutorId && !isValidId(payload.tutorId)) {
    return res.status(400).json({ success: false, message: "The selected tutor is invalid." });
  }
  payload.classGrade = String(payload.classGrade || "").trim();
  payload.subject = String(payload.subject || "").trim();
  payload.location = String(payload.location || "").trim();
  payload.tuitionMode = String(payload.tuitionMode || "").trim();
  payload.contactNumber = String(payload.contactNumber || "").trim();
  payload.preferredTiming = String(payload.preferredTiming || "").trim();
  if (!payload.classGrade || payload.classGrade.length > 80 || !payload.subject || payload.subject.length > 120 || !payload.location || payload.location.length > 160 || payload.tuitionMode !== "Home Tuition" || !/^[6-9]\d{9}$/.test(payload.contactNumber) || !payload.preferredTiming || payload.preferredTiming.length > 100) {
    return res.status(400).json({ success: false, message: "Please check the enquiry details and try again." });
  }

  try {
    const enquiry = await createHomepageEnquiry(payload);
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
    const content = await getHomepageRecord();
    return res.json({ success: true, content: content || emptyContent });
  } catch (error) {
    return next(error);
  }
};

export const listReviews = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;

  try {
    const content = await getHomepageRecord();
    return res.json({ success: true, reviews: content?.testimonials || [] });
  } catch (error) {
    return next(error);
  }
};

export const createReview = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  const payload = normalizeReview(req.body);
  const invalid = reviewError(payload);
  if (invalid) return res.status(400).json({ success: false, message: invalid });
  if (!validatePublication(payload, res)) return;

  try {
    const review = await createHomepageReview(payload);
    await invalidateCache(PUBLIC_CACHE_KEYS.homepage);
    return res.status(201).json({
      success: true,
      review,
      message: "Review added successfully.",
    });
  } catch (error) {
    return next(error);
  }
};

export const updateReview = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ success: false, message: "The selected review is invalid." });
  }

  try {
    const payload = normalizeReview(req.body);
    const invalid = reviewError(payload);
    if (invalid) return res.status(400).json({ success: false, message: invalid });
    if (!validatePublication(payload, res)) return;
    const review = await updateHomepageReview(req.params.id, payload);
    if (!review) return res.status(404).json({ success: false, message: "Review not found." });
    await invalidateCache(PUBLIC_CACHE_KEYS.homepage);
    return res.json({ success: true, review, message: "Review updated successfully." });
  } catch (error) {
    return next(error);
  }
};

export const deleteReview = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ success: false, message: "The selected review is invalid." });
  }

  try {
    if (!(await deleteHomepageReview(req.params.id))) return res.status(404).json({ success: false, message: "Review not found." });
    await invalidateCache(PUBLIC_CACHE_KEYS.homepage);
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

  if (invalidAreas || !Array.isArray(testimonials) || testimonials.length > 100 || testimonials.some((review) => !review || typeof review !== "object" || Array.isArray(review)) || !policies || typeof policies !== "object" || Array.isArray(policies)) {
    return res.status(400).json({
      success: false,
      message: "Please check service areas, testimonials and policies (maximum 100 list items).",
    });
  }
  if (testimonials.some((review) => review.isPublished && !review.consentConfirmed)) {
    return res.status(400).json({ success: false, message: "Confirm parent permission before publishing a review." });
  }

  try {
    const normalizedReviews = testimonials.map(normalizeReview);
    const invalidReview = normalizedReviews.map(reviewError).find(Boolean);
    if (invalidReview) return res.status(400).json({ success: false, message: invalidReview });
    if ([policies.privacy, policies.terms, policies.cancellation].some(policyError)) return res.status(400).json({ success: false, message: "Each policy needs a valid mode and text, HTML, CSS and JavaScript fields within the allowed lengths." });
    const content = await saveHomepageRecord({ serviceAreas: [...new Set(serviceAreas.map((area) => area.trim()))], testimonials: testimonials.map((item, index) => ({ ...normalizedReviews[index], _id: item._id })), policies });
    await invalidateCache(PUBLIC_CACHE_KEYS.homepage);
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
    const { items: enquiries, total } = await listHomepageEnquiries({ page, limit });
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
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ success: false, message: "The selected enquiry is invalid." });
  }
  if (!["new", "contacted", "matched", "closed"].includes(req.body?.status)) {
    return res.status(400).json({ success: false, message: "Invalid enquiry status." });
  }

  try {
    const enquiry = await updateHomepageEnquiryStatus(req.params.id, req.body.status);
    if (!enquiry) return res.status(404).json({ success: false, message: "Enquiry not found." });
    return res.json({ success: true, enquiry });
  } catch (error) {
    return next(error);
  }
};
