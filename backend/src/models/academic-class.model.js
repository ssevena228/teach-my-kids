import { query, withTransaction } from "../config/db.js";
import { booleanValue, newId } from "../utils/database.js";

const mapClass = (row) => row && ({
  _id: row.id, name: row.name, isActive: booleanValue(row.is_active), sortOrder: row.sort_order,
  createdAt: row.created_at, updatedAt: row.updated_at,
});

export const listClasses = async ({ activeOnly = false } = {}) => {
  const rows = await query(`SELECT * FROM academic_classes ${activeOnly ? "WHERE is_active = 1" : ""} ORDER BY sort_order ASC, name ASC`);
  return rows.map(mapClass);
};

export const findActiveClassNames = async (normalizedNames) => {
  if (!normalizedNames.length) return [];
  const placeholders = normalizedNames.map(() => "?").join(",");
  const rows = await query(`SELECT normalized_name FROM academic_classes WHERE is_active = 1 AND normalized_name IN (${placeholders})`, normalizedNames);
  return rows.map((row) => row.normalized_name);
};

export const createAcademicClass = async (data) => {
  const id = newId();
  await query("INSERT INTO academic_classes (id, name, normalized_name, is_active, sort_order) VALUES (?, ?, ?, ?, ?)",
    [id, data.name, data.normalizedName, data.isActive, data.sortOrder]);
  const [row] = await query("SELECT * FROM academic_classes WHERE id = ?", [id]);
  return mapClass(row);
};

export const updateAcademicClassById = async (id, data) => {
  const result = await query("UPDATE academic_classes SET name = ?, normalized_name = ?, is_active = ?, sort_order = ? WHERE id = ?",
    [data.name, data.normalizedName, data.isActive, data.sortOrder, id]);
  if (!result.affectedRows) return null;
  const [row] = await query("SELECT * FROM academic_classes WHERE id = ?", [id]);
  return mapClass(row);
};

export const deleteAcademicClassById = async (id) => (await query("DELETE FROM academic_classes WHERE id = ?", [id])).affectedRows > 0;

const defaults = [
  ...Array.from({ length: 12 }, (_, index) => `Class ${index + 1}`),
  "Class 1–5", "Class 6–8", "Class 9–10", "Class 11–12", "JEE Preparation", "NEET Preparation",
  "CUET Preparation", "Computer Courses", "Competitive Exams",
];

export const seedClassesOnFirstInstall = async () => withTransaction(async (connection) => {
  const [markers] = await connection.execute("SELECT meta_key FROM application_meta WHERE meta_key = ? FOR UPDATE", ["academic_class_catalog_seed_v1"]);
  if (markers.length) return;
  const [countRows] = await connection.execute("SELECT COUNT(*) AS count FROM academic_classes");
  if (!Number(countRows[0].count)) {
    for (const [index, name] of defaults.entries()) {
      await connection.execute("INSERT INTO academic_classes (id, name, normalized_name, sort_order) VALUES (?, ?, ?, ?)",
        [newId(), name, name.toLocaleLowerCase("en-IN"), (index + 1) * 10]);
    }
  }
  await connection.execute("INSERT INTO application_meta (meta_key, completed_at) VALUES (?, CURRENT_TIMESTAMP(3))", ["academic_class_catalog_seed_v1"]);
});
