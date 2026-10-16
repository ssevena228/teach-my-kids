import "dotenv/config";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import app from "../app.js";
import { env } from "../config/env.js";
import { connectDB, disconnectDB, query } from "../config/db.js";
import { resumeDirectory } from "../config/paths.js";
import { resetAdminPassword } from "../models/admin.model.js";
import { createFeaturedProfileRecord, deleteFeaturedProfileById, listFeaturedProfileRecords } from "../models/featured-profile.model.js";
import { newId } from "../utils/database.js";

assert.ok(env.nodeEnv === "test" && /test/i.test(env.dbName || ""), "Security integration tests require an isolated test database.");
const username = `test-${newId()}`;
const originalPassword = "OriginalPassword123";
const nextPassword = "UpdatedPassword456";
let server, baseUrl;
const profileIds = [];
const resumeName = `security-test-${randomUUID()}.pdf`;
before(async () => {
  assert.ok(await connectDB());
  await query("INSERT INTO admins (id,username,password_hash,role) VALUES (?,?,?,'admin')", [newId(), username, await bcrypt.hash(originalPassword, 12)]);
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await unlink(path.join(resumeDirectory, resumeName)).catch(() => {});
  for (const id of profileIds) await deleteFeaturedProfileById(id);
  await query("DELETE FROM admins WHERE username=?", [username]);
  await disconnectDB();
});
const login = async (password) => {
  const response = await fetch(`${baseUrl}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
  assert.equal(response.status, 200);
  return response.headers.get("set-cookie").split(";")[0];
};
const session = (cookie) => fetch(`${baseUrl}/api/auth/session`, { headers: { cookie } });

test("password change and administrative reset invalidate all previous sessions", async () => {
  const first = await login(originalPassword), second = await login(originalPassword);
  assert.equal((await session(first)).status, 200);
  const changed = await fetch(`${baseUrl}/api/auth/change-password`, { method: "POST", headers: { cookie: first, "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword: originalPassword, newPassword: nextPassword, confirmPassword: nextPassword }) });
  assert.equal(changed.status, 200);
  assert.equal((await session(first)).status, 401);
  assert.equal((await session(second)).status, 401);
  const renewed = await login(nextPassword);
  assert.equal((await session(renewed)).status, 200);
  await resetAdminPassword(username, originalPassword);
  assert.equal((await session(renewed)).status, 401);
});

test("local CVs are blocked even when the file exists", async () => {
  await writeFile(path.join(resumeDirectory, resumeName), "%PDF-1.4 test fixture");
  const response = await fetch(`${baseUrl}/uploads/resumes/${resumeName}`, { method: "HEAD" });
  assert.equal(response.status, 404);
});

test("active profiles without consent are excluded from public queries", async () => {
  for (const consentConfirmed of [false, true]) {
    const profile = await createFeaturedProfileRecord({ type: "student", name: "Test Student", school: "Test School", classGrade: "1", achievement: "Progress", isActive: true, sortOrder: 0, consentConfirmed });
    profileIds.push(profile._id);
  }
  const published = await listFeaturedProfileRecords({ activeOnly: true });
  assert.equal(published.some((item) => item._id === profileIds[0]), false);
  assert.equal(published.some((item) => item._id === profileIds[1]), true);
});

test("malformed auth cookies return unauthorized instead of server errors", async () => {
  assert.equal((await session("admin_session=%invalid")).status, 401);
});
