import { query, withTransaction } from "../config/db.js";
import { booleanValue, newId } from "../utils/database.js";

export const createSubjectSlug = (value) => String(value || "")
  .trim().toLowerCase().normalize("NFKD")
  .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-").replace(/^-+|-+$/g, "");

const mapSubject = (row) => row && ({
  _id: row.id, name: row.name, slug: row.slug, icon: row.icon,
  description: row.description, isActive: booleanValue(row.is_active), sortOrder: row.sort_order,
  createdAt: row.created_at, updatedAt: row.updated_at,
});

export const listSubjects = async ({ activeOnly = false } = {}) => {
  const rows = await query(`SELECT * FROM subjects ${activeOnly ? "WHERE is_active = 1" : ""} ORDER BY sort_order ASC, name ASC`);
  return rows.map(mapSubject);
};

export const findActiveSubjectNames = async (normalizedNames) => {
  if (!normalizedNames.length) return [];
  const placeholders = normalizedNames.map(() => "?").join(",");
  const rows = await query(`SELECT normalized_name FROM subjects WHERE is_active = 1 AND normalized_name IN (${placeholders})`, normalizedNames);
  return rows.map((row) => row.normalized_name);
};

export const createSubject = async (data) => {
  const id = newId();
  await query("INSERT INTO subjects (id, name, normalized_name, slug, icon, description, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [id, data.name, data.normalizedName, data.slug, data.icon, data.description, data.isActive, data.sortOrder]);
  const [row] = await query("SELECT * FROM subjects WHERE id = ?", [id]);
  return mapSubject(row);
};

export const updateSubjectById = async (id, data) => {
  const result = await query("UPDATE subjects SET name = ?, normalized_name = ?, slug = ?, icon = ?, description = ?, is_active = ?, sort_order = ? WHERE id = ?",
    [data.name, data.normalizedName, data.slug, data.icon, data.description, data.isActive, data.sortOrder, id]);
  if (!result.affectedRows) return null;
  const [row] = await query("SELECT * FROM subjects WHERE id = ?", [id]);
  return mapSubject(row);
};

export const deleteSubjectById = async (id) => (await query("DELETE FROM subjects WHERE id = ?", [id])).affectedRows > 0;
export const countActiveSubjects = async () => Number((await query("SELECT COUNT(*) AS count FROM subjects WHERE is_active = 1"))[0].count);

const defaults = [
  ["Mathematics", "∑"], ["Science", "⚗"], ["English", "Aa"], ["Hindi", "अ"],
  ["Social Science", "◎"], ["Environmental Studies (EVS)", "♧"], ["Physics", "λ"],
  ["Chemistry", "H₂"], ["Biology", "✿"], ["Computer Science", "</>"],
  ["Accountancy", "₹"], ["Business Studies", "▦"], ["Economics", "↗"],
  ["Geography", "⌖"], ["History", "◷"], ["Political Science", "⚖"],
  ["Sanskrit", "सं"], ["JEE Preparation", "J"], ["NEET Preparation", "N"], ["CUET Preparation", "C"],
];

export const seedSubjectsOnFirstInstall = async () => withTransaction(async (connection) => {
  const [markers] = await connection.execute("SELECT meta_key FROM application_meta WHERE meta_key = ? FOR UPDATE", ["subject_catalog_seed_v1"]);
  if (markers.length) return;
  const [countRows] = await connection.execute("SELECT COUNT(*) AS count FROM subjects");
  if (!Number(countRows[0].count)) {
    for (const [index, [name, icon]] of defaults.entries()) {
      await connection.execute("INSERT INTO subjects (id, name, normalized_name, slug, icon, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
        [newId(), name, name.toLocaleLowerCase("en-IN"), createSubjectSlug(name), icon, (index + 1) * 10]);
    }
  }
  await connection.execute("INSERT INTO application_meta (meta_key, completed_at) VALUES (?, CURRENT_TIMESTAMP(3))", ["subject_catalog_seed_v1"]);
});
