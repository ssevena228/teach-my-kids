import { query, withTransaction } from "../config/db.js";
import { newId } from "../utils/database.js";

export const DEFAULT_SITE_SETTINGS = {
  showNavbarBrandName: false,
  brandName: "", logoUrl: "", supportHeading: "", supportText: "",
  phone: "", whatsapp: "", email: "", location: "",
  responseHours: [], averageResponse: "",
  socialLinks: { facebook: "", instagram: "", youtube: "" },
};

const mapSettings = (row, hours = []) => row && ({
  showNavbarBrandName: Boolean(row.show_navbar_brand_name),
  _id: row.id, key: row.settings_key, brandName: row.brand_name || "", logoUrl: row.logo_url || "",
  supportHeading: row.support_heading || "", supportText: row.support_text || "", phone: row.phone || "",
  whatsapp: row.whatsapp || "", email: row.email || "", location: row.location || "",
  responseHours: hours, averageResponse: row.average_response || "",
  socialLinks: { facebook: row.facebook_url || "", instagram: row.instagram_url || "", youtube: row.youtube_url || "" },
  createdAt: row.created_at, updatedAt: row.updated_at,
});

export const getSiteSettingsRecord = async () => {
  const row = (await query("SELECT * FROM site_settings WHERE settings_key = 'contact' LIMIT 1"))[0];
  if (!row) return null;
  const hours = await query("SELECT label, hours FROM site_response_hours WHERE site_settings_id = ? ORDER BY sort_order", [row.id]);
  return mapSettings(row, hours);
};

export const getBrandName = async () => (await query("SELECT brand_name FROM site_settings WHERE settings_key = 'contact' LIMIT 1"))[0]?.brand_name || null;

export const saveSiteSettings = async (changes) => {
  const savedId = await withTransaction(async (connection) => {
    const [rows] = await connection.execute("SELECT id FROM site_settings WHERE settings_key = 'contact' FOR UPDATE");
    const id = rows[0]?.id || newId();
    if (!rows.length) await connection.execute("INSERT INTO site_settings (id, settings_key) VALUES (?, 'contact')", [id]);
    const columns = {
      showNavbarBrandName: "show_navbar_brand_name",
      brandName: "brand_name", logoUrl: "logo_url", supportHeading: "support_heading", supportText: "support_text",
      phone: "phone", whatsapp: "whatsapp", email: "email", location: "location", averageResponse: "average_response",
    };
    const entries = Object.entries(columns).filter(([key]) => changes[key] !== undefined);
    if (entries.length) await connection.execute(`UPDATE site_settings SET ${entries.map(([, column]) => `${column} = ?`).join(", ")} WHERE id = ?`, [...entries.map(([key]) => key === "showNavbarBrandName" ? changes[key] : changes[key] || null), id]);
    if (changes.socialLinks !== undefined) await connection.execute("UPDATE site_settings SET facebook_url=?, instagram_url=?, youtube_url=? WHERE id=?",
      [changes.socialLinks?.facebook || null, changes.socialLinks?.instagram || null, changes.socialLinks?.youtube || null, id]);
    if (changes.responseHours !== undefined) {
      await connection.execute("DELETE FROM site_response_hours WHERE site_settings_id = ?", [id]);
      for (const [index, item] of changes.responseHours.entries()) await connection.execute("INSERT INTO site_response_hours (site_settings_id, label, hours, sort_order) VALUES (?, ?, ?, ?)", [id, item.label, item.hours, index]);
    } else if (!rows.length) {
      for (const [index, item] of DEFAULT_SITE_SETTINGS.responseHours.entries()) await connection.execute("INSERT INTO site_response_hours (site_settings_id, label, hours, sort_order) VALUES (?, ?, ?, ?)", [id, item.label, item.hours, index]);
    }
    return id;
  });
  void savedId;
  return getSiteSettingsRecord();
};
