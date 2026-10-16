import { query, withTransaction } from "../config/db.js";
import { booleanValue, newId } from "../utils/database.js";

const mapVacancy = (row) => row && ({
  _id: row.id, title: row.title, department: row.department || "", location: row.location,
  type: row.type, experience: row.experience, excerpt: row.excerpt || "", description: row.description,
  skills: row.skills || [], isActive: booleanValue(row.is_active), sortOrder: row.sort_order,
  createdAt: row.created_at, updatedAt: row.updated_at,
});

const attachSkills = async (rows) => {
  if (!rows.length) return [];
  const placeholders = rows.map(() => "?").join(",");
  const skills = await query(`SELECT vacancy_id, skill FROM vacancy_skills WHERE vacancy_id IN (${placeholders}) ORDER BY sort_order`, rows.map((row) => row.id));
  const grouped = new Map();
  for (const row of skills) grouped.set(row.vacancy_id, [...(grouped.get(row.vacancy_id) || []), row.skill]);
  return rows.map((row) => mapVacancy({ ...row, skills: grouped.get(row.id) || [] }));
};

export const listVacancyRecords = async ({ activeOnly = false } = {}) => attachSkills(await query(
  `SELECT * FROM vacancies ${activeOnly ? "WHERE is_active = 1" : ""} ORDER BY sort_order ASC, created_at DESC`,
));

const findVacancyById = async (id) => (await attachSkills(await query("SELECT * FROM vacancies WHERE id = ?", [id])))[0] || null;

const writeSkills = async (connection, id, skills) => {
  await connection.execute("DELETE FROM vacancy_skills WHERE vacancy_id = ?", [id]);
  for (const [index, skill] of skills.entries()) await connection.execute("INSERT INTO vacancy_skills (vacancy_id, skill, sort_order) VALUES (?, ?, ?)", [id, skill, index]);
};

export const createVacancyRecord = async (data) => {
  const id = newId();
  await withTransaction(async (connection) => {
    await connection.execute(`INSERT INTO vacancies (id, title, department, location, type, experience, excerpt, description, is_active, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [id, data.title, data.department || null, data.location, data.type, data.experience, data.excerpt || null, data.description, data.isActive, data.sortOrder]);
    await writeSkills(connection, id, data.skills);
  });
  return findVacancyById(id);
};

export const updateVacancyById = async (id, data) => {
  const updated = await withTransaction(async (connection) => {
    const [result] = await connection.execute(`UPDATE vacancies SET title=?, department=?, location=?, type=?, experience=?, excerpt=?, description=?, is_active=?, sort_order=? WHERE id=?`,
      [data.title, data.department || null, data.location, data.type, data.experience, data.excerpt || null, data.description, data.isActive, data.sortOrder, id]);
    if (!result.affectedRows) return false;
    await writeSkills(connection, id, data.skills);
    return true;
  });
  return updated ? findVacancyById(id) : null;
};

export const deleteVacancyById = async (id) => (await query("DELETE FROM vacancies WHERE id = ?", [id])).affectedRows > 0;
