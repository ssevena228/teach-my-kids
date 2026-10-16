import "dotenv/config";
import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { env } from "../config/env.js";
import { connectDB, disconnectDB, query } from "../config/db.js";
import { seedSubjectsOnFirstInstall } from "../models/subject.model.js";
import { seedClassesOnFirstInstall } from "../models/academic-class.model.js";
import { runFirstInstallSeed } from "../models/first-install-seed.js";
import { newId } from "../utils/database.js";

assert.ok(env.nodeEnv === "test" && /test/i.test(env.dbName || ""), "Startup tests require an isolated test database.");
before(async () => assert.ok(await connectDB()));
after(disconnectDB);
const count = async (table) => Number((await query(`SELECT COUNT(*) n FROM ${table}`))[0].n);

test("concurrent first boots seed each catalog exactly once without marker gap-lock deadlocks", async () => {
  assert.equal(await count("subjects"), 0);
  assert.equal(await count("academic_classes"), 0);
  await Promise.all(Array.from({ length: 8 }, () => Promise.all([seedSubjectsOnFirstInstall(), seedClassesOnFirstInstall()])));
  assert.equal(await count("subjects"), 20);
  assert.equal(await count("academic_classes"), 21);
  assert.equal(await count("application_meta"), 2);
});

test("restart preserves administrator edits and deliberately removed defaults", async () => {
  const [subject] = await query("SELECT id FROM subjects LIMIT 1");
  await query("DELETE FROM subjects WHERE id=?", [subject.id]);
  const [item] = await query("SELECT id FROM academic_classes LIMIT 1");
  await query("UPDATE academic_classes SET name='Custom Class',normalized_name='custom class' WHERE id=?", [item.id]);
  await Promise.all([seedSubjectsOnFirstInstall(), seedClassesOnFirstInstall()]);
  assert.equal(await count("subjects"), 19);
  assert.equal((await query("SELECT name FROM academic_classes WHERE id=?", [item.id]))[0].name, "Custom Class");
});

test("failed seeding rolls back both marker and data so a later boot can retry", async () => {
  const id = newId();
  await assert.rejects(runFirstInstallSeed("test_failed_seed", async (connection) => {
    await connection.execute("INSERT INTO subjects (id,name,normalized_name,slug,icon,sort_order) VALUES (?, 'Test Rollback', 'test rollback', 'test-rollback', 'T', 0)", [id]);
    throw new Error("Simulated seed failure");
  }), /Simulated seed failure/);
  assert.equal((await query("SELECT id FROM subjects WHERE id=?", [id])).length, 0);
  assert.equal((await query("SELECT meta_key FROM application_meta WHERE meta_key='test_failed_seed'")).length, 0);
  await runFirstInstallSeed("test_failed_seed", async () => {});
  assert.equal((await query("SELECT meta_key FROM application_meta WHERE meta_key='test_failed_seed'")).length, 1);
});
