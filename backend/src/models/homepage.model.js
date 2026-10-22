import { decodePolicy, encodePolicy } from "../utils/policy-content.js";
import { query, withTransaction } from "../config/db.js";
import { booleanValue, isValidId, newId } from "../utils/database.js";

const mapReview = (row) => ({
  _id: row.id, name: row.name, classGrade: row.class_grade, review: row.review,
  location: row.location || "", rating: row.rating, consentConfirmed: booleanValue(row.consent_confirmed),
  isPublished: booleanValue(row.is_published), createdAt: row.created_at, updatedAt: row.updated_at,
});
const mapEnquiry = (row) => row && ({
  _id: row.id, classGrade: row.class_grade, subject: row.subject, location: row.location,
  tuitionMode: row.tuition_mode, contactNumber: row.contact_number, preferredTiming: row.preferred_timing,
  tutorId: row.tutor_id, contactConsent: booleanValue(row.contact_consent), status: row.status,
  createdAt: row.created_at, updatedAt: row.updated_at,
});

const ensureHomepage = async (connection) => {
  const [rows] = await connection.execute("SELECT id FROM homepage_content WHERE content_key='homepage' FOR UPDATE");
  if (rows[0]) return rows[0].id;
  const id = newId();
  await connection.execute("INSERT INTO homepage_content (id, content_key) VALUES (?, 'homepage')", [id]);
  return id;
};

export const getHomepageRecord = async () => {
  const row = (await query("SELECT * FROM homepage_content WHERE content_key='homepage' LIMIT 1"))[0];
  if (!row) return null;
  const [areas, reviews] = await Promise.all([
    query("SELECT area FROM homepage_service_areas WHERE homepage_id=? ORDER BY sort_order", [row.id]),
    query("SELECT * FROM homepage_testimonials WHERE homepage_id=? ORDER BY sort_order, created_at", [row.id]),
  ]);
  return {
    _id: row.id, key: row.content_key, serviceAreas: areas.map((item) => item.area), testimonials: reviews.map(mapReview),
    policies: { privacy: decodePolicy(row.privacy_policy), terms: decodePolicy(row.terms_policy), cancellation: decodePolicy(row.cancellation_policy) },
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
};

export const saveHomepageRecord = async ({ serviceAreas, testimonials, policies }) => {
  await withTransaction(async (connection) => {
    const id = await ensureHomepage(connection);
    await connection.execute("UPDATE homepage_content SET privacy_policy=?, terms_policy=?, cancellation_policy=? WHERE id=?", [policies.privacy == null ? null : encodePolicy(policies.privacy), policies.terms == null ? null : encodePolicy(policies.terms), policies.cancellation == null ? null : encodePolicy(policies.cancellation), id]);
    await connection.execute("DELETE FROM homepage_service_areas WHERE homepage_id=?", [id]);
    for (const [index, area] of serviceAreas.entries()) await connection.execute("INSERT INTO homepage_service_areas (homepage_id, area, sort_order) VALUES (?, ?, ?)", [id, area, index]);
    await connection.execute("DELETE FROM homepage_testimonials WHERE homepage_id=?", [id]);
    for (const [index, review] of testimonials.entries()) {
      await connection.execute(`INSERT INTO homepage_testimonials (id, homepage_id, name, class_grade, review, location, rating, consent_confirmed, is_published, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [isValidId(review._id) ? review._id : newId(), id, review.name, review.classGrade, review.review, review.location || null, review.rating, review.consentConfirmed, review.isPublished, index]);
    }
  });
  return getHomepageRecord();
};

export const createHomepageReview = async (review) => {
  const id = newId();
  await withTransaction(async (connection) => {
    const homepageId = await ensureHomepage(connection);
    const [counts] = await connection.execute("SELECT COUNT(*) AS count FROM homepage_testimonials WHERE homepage_id=?", [homepageId]);
    if (Number(counts[0].count) >= 100) { const error = new Error("A maximum of 100 reviews can be added."); error.status = 400; throw error; }
    await connection.execute(`INSERT INTO homepage_testimonials (id, homepage_id, name, class_grade, review, location, rating, consent_confirmed, is_published, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [id, homepageId, review.name, review.classGrade, review.review, review.location || null, review.rating, review.consentConfirmed, review.isPublished, Number(counts[0].count)]);
  });
  return mapReview((await query("SELECT * FROM homepage_testimonials WHERE id=?", [id]))[0]);
};

export const updateHomepageReview = async (id, review) => {
  const result = await query(`UPDATE homepage_testimonials SET name=?, class_grade=?, review=?, location=?, rating=?, consent_confirmed=?, is_published=? WHERE id=?`,
    [review.name, review.classGrade, review.review, review.location || null, review.rating, review.consentConfirmed, review.isPublished, id]);
  return result.affectedRows ? mapReview((await query("SELECT * FROM homepage_testimonials WHERE id=?", [id]))[0]) : null;
};

export const deleteHomepageReview = async (id) => (await query("DELETE FROM homepage_testimonials WHERE id=?", [id])).affectedRows > 0;

export const createHomepageEnquiry = async (data) => {
  const id = newId();
  await query(`INSERT INTO homepage_enquiries (id, class_grade, subject, location, tuition_mode, contact_number, preferred_timing, tutor_id, contact_consent)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [id, data.classGrade, data.subject, data.location, data.tuitionMode, data.contactNumber, data.preferredTiming, data.tutorId || null, data.contactConsent]);
  return mapEnquiry((await query("SELECT * FROM homepage_enquiries WHERE id=?", [id]))[0]);
};

export const listHomepageEnquiries = async ({ page, limit }) => {
  const [rows, countRows] = await Promise.all([
    query("SELECT * FROM homepage_enquiries ORDER BY created_at DESC LIMIT ? OFFSET ?", [limit, (page - 1) * limit]),
    query("SELECT COUNT(*) AS count FROM homepage_enquiries"),
  ]);
  return { items: rows.map(mapEnquiry), total: Number(countRows[0].count) };
};

export const updateHomepageEnquiryStatus = async (id, status) => {
  const result = await query("UPDATE homepage_enquiries SET status=? WHERE id=?", [status, id]);
  return result.affectedRows ? mapEnquiry((await query("SELECT * FROM homepage_enquiries WHERE id=?", [id]))[0]) : null;
};

export const countNewHomepageEnquiries = async () => Number((await query("SELECT COUNT(*) AS count FROM homepage_enquiries WHERE status='new'"))[0].count);
