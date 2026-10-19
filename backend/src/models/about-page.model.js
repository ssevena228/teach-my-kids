import { query, withTransaction } from "../config/db.js";
import { booleanValue, newId } from "../utils/database.js";

export const defaultAboutPage = () => ({
  isPublished: true,
  hero: { eyebrow: "About {brandName}", title: "Personal guidance that helps every learner grow", description: "We connect families with verified, capable tutors for focused home tuition built around each student's goals." },
  story: { title: "Learning works better when it feels personal", paragraphs: ["{brandName} was created to make finding the right home tutor simpler, safer, and more dependable for families.", "We bring students, parents, and educators together with thoughtful matching and ongoing support—so learning can move forward with confidence."] },
  mission: { title: "Our mission", text: "Make quality, one-to-one learning accessible by matching every student with a tutor who understands their needs." },
  vision: { title: "Our vision", text: "A future where every learner has the personal support and confidence to achieve more." },
  stats: [{ value: "1:1", label: "Personal attention" }, { value: "100%", label: "Home tuition focused" }, { value: "7 days", label: "Support through the week" }],
  values: [{ icon: "✓", title: "Trust first", description: "We prioritize verified information, clear communication, and dependable support." }, { icon: "◎", title: "The right match", description: "Every learner is different, so tutor selection should be thoughtful and personal." }, { icon: "↗", title: "Real progress", description: "We focus on confidence, consistency, and learning outcomes that last." }],
  cta: { title: "Ready to find the right tutor?", description: "Tell us what your child needs and our team will help you take the next step.", buttonLabel: "Find a tutor", buttonLink: "/contact?role=student" },
});

const mapPage = (row, paragraphs, stats, values) => row && ({
  _id: row.id, key: row.page_key, isPublished: booleanValue(row.is_published),
  hero: { eyebrow: row.hero_eyebrow, title: row.hero_title, description: row.hero_description },
  story: { title: row.story_title, paragraphs: paragraphs.map((item) => item.paragraph) },
  mission: { title: row.mission_title, text: row.mission_text }, vision: { title: row.vision_title, text: row.vision_text },
  stats: stats.map(({ value, label }) => ({ value, label })),
  values: values.map(({ icon, title, description }) => ({ icon, title, description })),
  cta: { title: row.cta_title, description: row.cta_description, buttonLabel: row.cta_button_label, buttonLink: row.cta_button_link },
  createdAt: row.created_at, updatedAt: row.updated_at,
});

export const getAboutPageRecord = async () => {
  const row = (await query("SELECT * FROM about_pages WHERE page_key = 'about' LIMIT 1"))[0];
  if (!row) return null;
  const [paragraphs, stats, values] = await Promise.all([
    query("SELECT paragraph FROM about_story_paragraphs WHERE about_page_id=? ORDER BY sort_order", [row.id]),
    query("SELECT value, label FROM about_stats WHERE about_page_id=? ORDER BY sort_order", [row.id]),
    query("SELECT icon, title, description FROM about_values WHERE about_page_id=? ORDER BY sort_order", [row.id]),
  ]);
  return mapPage(row, paragraphs, stats, values);
};

export const saveAboutPage = async (content) => {
  await withTransaction(async (connection) => {
    const [rows] = await connection.execute("SELECT id FROM about_pages WHERE page_key='about' FOR UPDATE");
    const id = rows[0]?.id || newId();
    await connection.execute(`INSERT INTO about_pages (id, page_key, is_published, hero_eyebrow, hero_title, hero_description, story_title, mission_title, mission_text, vision_title, vision_text, cta_title, cta_description, cta_button_label, cta_button_link)
      VALUES (?, 'about', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE is_published=VALUES(is_published), hero_eyebrow=VALUES(hero_eyebrow), hero_title=VALUES(hero_title), hero_description=VALUES(hero_description), story_title=VALUES(story_title), mission_title=VALUES(mission_title), mission_text=VALUES(mission_text), vision_title=VALUES(vision_title), vision_text=VALUES(vision_text), cta_title=VALUES(cta_title), cta_description=VALUES(cta_description), cta_button_label=VALUES(cta_button_label), cta_button_link=VALUES(cta_button_link)`,
    [id, content.isPublished, content.hero.eyebrow, content.hero.title, content.hero.description, content.story.title, content.mission.title, content.mission.text, content.vision.title, content.vision.text, content.cta.title, content.cta.description, content.cta.buttonLabel, content.cta.buttonLink]);
    await Promise.all(["about_story_paragraphs", "about_stats", "about_values"].map((table) => connection.execute(`DELETE FROM ${table} WHERE about_page_id=?`, [id])));
    for (const [index, paragraph] of content.story.paragraphs.entries()) await connection.execute("INSERT INTO about_story_paragraphs (about_page_id, paragraph, sort_order) VALUES (?, ?, ?)", [id, paragraph, index]);
    for (const [index, item] of content.stats.entries()) await connection.execute("INSERT INTO about_stats (about_page_id, value, label, sort_order) VALUES (?, ?, ?, ?)", [id, item.value, item.label, index]);
    for (const [index, item] of content.values.entries()) await connection.execute("INSERT INTO about_values (about_page_id, icon, title, description, sort_order) VALUES (?, ?, ?, ?, ?)", [id, item.icon, item.title, item.description, index]);
  });
  return getAboutPageRecord();
};
