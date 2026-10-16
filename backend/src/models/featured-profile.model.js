import { query, withTransaction } from "../config/db.js";
import { booleanValue, newId } from "../utils/database.js";

const mapProfile = (row) => row && ({
  _id: row.id, type: row.type, name: row.name, qualification: row.qualification || "",
  subjects: row.subjects || [], locations: row.locations || [], experience: row.experience,
  school: row.school || "", classGrade: row.class_grade || "", achievement: row.achievement || "",
  imageUrl: row.image_url || "", galleryImages: row.gallery_images || [],
  teacherId: row.teacher_id && Object.hasOwn(row, "teacher_verification_status")
    ? { _id: row.teacher_id, verificationStatus: row.teacher_verification_status, deletedAt: row.teacher_deleted_at, preferredLocations: row.teacher_locations || [] }
    : row.teacher_id || null,
  consentConfirmed: booleanValue(row.consent_confirmed), description: row.description || "",
  isActive: booleanValue(row.is_active), sortOrder: row.sort_order, createdAt: row.created_at, updatedAt: row.updated_at,
});

const attachLists = async (rows) => {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id); const placeholders = ids.map(() => "?").join(",");
  const teacherIds = [...new Set(rows.map((row) => row.teacher_id).filter(Boolean))];
  const [subjects, locations, images, teacherLocations] = await Promise.all([
    query(`SELECT profile_id, subject_name FROM featured_profile_subjects WHERE profile_id IN (${placeholders}) ORDER BY sort_order`, ids),
    query(`SELECT profile_id, location FROM featured_profile_locations WHERE profile_id IN (${placeholders}) ORDER BY sort_order`, ids),
    query(`SELECT profile_id, image_url FROM featured_profile_gallery_images WHERE profile_id IN (${placeholders}) ORDER BY sort_order`, ids),
    teacherIds.length ? query(`SELECT teacher_id, location FROM teacher_preferred_locations WHERE teacher_id IN (${teacherIds.map(() => "?").join(",")}) ORDER BY sort_order`, teacherIds) : [],
  ]);
  const group = (items, key) => items.reduce((map, item) => map.set(item.profile_id, [...(map.get(item.profile_id) || []), item[key]]), new Map());
  const subjectsById = group(subjects, "subject_name"); const locationsById = group(locations, "location"); const imagesById = group(images, "image_url");
  const teacherLocationsById = teacherLocations.reduce((map, item) => map.set(item.teacher_id, [...(map.get(item.teacher_id) || []), item.location]), new Map());
  return rows.map((row) => mapProfile({ ...row, subjects: subjectsById.get(row.id) || [], locations: locationsById.get(row.id) || [], gallery_images: imagesById.get(row.id) || [], teacher_locations: teacherLocationsById.get(row.teacher_id) || [] }));
};

export const listFeaturedProfileRecords = async ({ activeOnly = false } = {}) => attachLists(await query(activeOnly
  ? `SELECT fp.*, tr.verification_status AS teacher_verification_status, tr.deleted_at AS teacher_deleted_at
     FROM featured_profiles fp LEFT JOIN teacher_registrations tr ON tr.id=fp.teacher_id
     WHERE fp.is_active=1 AND fp.consent_confirmed=1 ORDER BY fp.type ASC, fp.sort_order ASC, fp.created_at DESC`
  : "SELECT * FROM featured_profiles ORDER BY type ASC, sort_order ASC, created_at DESC"));

export const findFeaturedProfileById = async (id) => (await attachLists(await query("SELECT * FROM featured_profiles WHERE id=?", [id])))[0] || null;

const writeLists = async (connection, id, data) => {
  await Promise.all(["featured_profile_subjects", "featured_profile_locations", "featured_profile_gallery_images"].map((table) => connection.execute(`DELETE FROM ${table} WHERE profile_id=?`, [id])));
  for (const [index, value] of (data.subjects || []).entries()) await connection.execute("INSERT INTO featured_profile_subjects (profile_id, subject_name, sort_order) VALUES (?, ?, ?)", [id, value, index]);
  for (const [index, value] of (data.locations || []).entries()) await connection.execute("INSERT INTO featured_profile_locations (profile_id, location, sort_order) VALUES (?, ?, ?)", [id, value, index]);
  for (const [index, value] of (data.galleryImages || []).entries()) await connection.execute("INSERT INTO featured_profile_gallery_images (profile_id, image_url, sort_order) VALUES (?, ?, ?)", [id, value, index]);
};

export const createFeaturedProfileRecord = async (data) => {
  const id = newId();
  await withTransaction(async (connection) => {
    await connection.execute(`INSERT INTO featured_profiles (id,type,name,qualification,experience,school,class_grade,achievement,image_url,teacher_id,consent_confirmed,description,is_active,sort_order)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [id, data.type, data.name, data.qualification || null, data.experience ?? null, data.school || null, data.classGrade || null, data.achievement || null, data.imageUrl || null, data.teacherId || null, data.consentConfirmed || false, data.description || null, data.isActive, data.sortOrder]);
    await writeLists(connection, id, data);
  });
  return findFeaturedProfileById(id);
};

export const updateFeaturedProfileById = async (id, data) => {
  const updated = await withTransaction(async (connection) => {
    const [result] = await connection.execute(`UPDATE featured_profiles SET type=?,name=?,qualification=?,experience=?,school=?,class_grade=?,achievement=?,image_url=?,teacher_id=?,consent_confirmed=?,description=?,is_active=?,sort_order=? WHERE id=?`,
      [data.type, data.name, data.qualification || null, data.experience ?? null, data.school || null, data.classGrade || null, data.achievement || null, data.imageUrl || null, data.teacherId || null, data.consentConfirmed || false, data.description || null, data.isActive, data.sortOrder, id]);
    if (!result.affectedRows) return false;
    await writeLists(connection, id, data);
    return true;
  });
  return updated ? findFeaturedProfileById(id) : null;
};

export const deleteFeaturedProfileById = async (id) => (await query("DELETE FROM featured_profiles WHERE id=?", [id])).affectedRows > 0;
