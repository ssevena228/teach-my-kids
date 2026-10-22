import 'dotenv/config';
import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { once } from 'node:events';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { env } from '../config/env.js';
import { connectDB, disconnectDB, query } from '../config/db.js';
import { newId } from '../utils/database.js';
import { getHomepageRecord, saveHomepageRecord } from '../models/homepage.model.js';

assert.ok(env.nodeEnv === 'test' && /test/i.test(env.dbName || ''), 'Policy tests require an isolated test database.');
let server, baseUrl, cookie, previous;
const username = `policy-${newId()}`;
const payload = {
  serviceAreas: ['Test City'], testimonials: [],
  policies: {
    privacy: { mode: 'html', text: 'Previous text', html: '<h1>Privacy</h1><p>नमस्ते &amp; Welcome</p>', css: 'h1 {color: purple}', js: 'document.body.dataset.loaded = "yes";' },
    terms: 'Existing plain text terms',
    cancellation: { mode: 'text', text: 'Refund terms', html: '<h2>Refund</h2>', css: '', js: '' },
  },
};
before(async () => {
  assert.ok(await connectDB());
  previous = await getHomepageRecord();
  await query("INSERT INTO admins (id,username,password_hash,role) VALUES (?,?,?,'admin')", [newId(), username, await bcrypt.hash('PolicyTestPassword123', 10)]);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(`${baseUrl}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password: 'PolicyTestPassword123' }) });
  assert.equal(response.status, 200);
  cookie = response.headers.get('set-cookie').split(';')[0];
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (previous) await saveHomepageRecord(previous);
  else await query("DELETE FROM homepage_content WHERE content_key='homepage'");
  await query('DELETE FROM admins WHERE username=?', [username]);
  await disconnectDB();
});
const read = async (path, authenticated = true) => {
  const response = await fetch(baseUrl + path, { headers: authenticated ? { cookie } : {} });
  return { status: response.status, body: await response.json() };
};
const save = async (body, authenticated = true) => {
  const response = await fetch(`${baseUrl}/api/homepage/admin`, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(authenticated ? { cookie } : {}) }, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
};
test('only admins can read editable content or save policies', async () => {
  assert.equal((await read('/api/homepage/admin', false)).status, 401);
  assert.equal((await save(payload, false)).status, 401);
});
test('all three policy formats survive database storage, admin reload and public API', async () => {
  const saved = await save(payload);
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body.content.policies, payload.policies);
  const admin = await read('/api/homepage/admin');
  const published = await read('/api/homepage', false);
  assert.equal(admin.status, 200);
  assert.equal(published.status, 200);
  assert.deepEqual(admin.body.content.policies, payload.policies);
  assert.deepEqual(published.body.content.policies, payload.policies);
  const [row] = await query("SELECT privacy_policy, terms_policy FROM homepage_content WHERE content_key='homepage'");
  assert.ok(row.privacy_policy.startsWith('policy:v1:'));
  assert.equal(row.terms_policy, payload.policies.terms);
});
test('malformed or oversized policy payloads return 400 without changing saved content', async () => {
  const invalid = [
    { ...payload, policies: [] },
    { ...payload, testimonials: [null] },
    ...[null, {}, { ...payload.policies.privacy, mode: 'script' }, { ...payload.policies.privacy, js: null }, { ...payload.policies.privacy, html: 'x'.repeat(20001) }, { ...payload.policies.privacy, css: 'x'.repeat(20001) }, { ...payload.policies.privacy, js: 'x'.repeat(20001) }].slice(1).map(value => ({ ...payload, policies: { ...payload.policies, privacy: value } })),
  ];
  for (const body of invalid) assert.equal((await save(body)).status, 400);
  assert.deepEqual((await read('/api/homepage')).body.content.policies, payload.policies);
});
test('legacy plain text and older HTML records without JavaScript remain supported', async () => {
  const compatible = { ...payload, policies: { privacy: 'Old privacy copy', terms: { mode: 'html', text: '', html: '<p>Older HTML</p>', css: '' }, cancellation: '' } };
  assert.equal((await save(compatible)).status, 200);
  assert.deepEqual((await read('/api/homepage', false)).body.content.policies, compatible.policies);
});
