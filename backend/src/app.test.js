import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import app from "./app.js";

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("liveness is independent from external dependencies and returns a request id", async () => {
  const response = await fetch(`${baseUrl}/api/health/live`, {
    headers: { "x-request-id": "health-test" },
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-request-id"), "health-test");
  assert.equal(body.status, "alive");
});

test("readiness reports unavailable dependencies", async () => {
  const response = await fetch(`${baseUrl}/api/health/ready`);
  const body = await response.json();

  assert.equal(response.status, 503);
  assert.equal(body.success, false);
  assert.equal(body.checks.database, false);
  assert.equal(body.checks.cache, true);
});

test("CORS rejects origins outside the configured allowlist", async () => {
  const response = await fetch(`${baseUrl}/api/health/live`, {
    headers: { origin: "https://untrusted.example" },
  });
  const body = await response.json();

  assert.equal(response.status, 403);
  assert.equal(body.success, false);
  assert.equal(body.message, "Origin is not allowed.");
  assert.ok(body.requestId);
});

test("Google Drive settings are admin-only", async () => {
  const response = await fetch(`${baseUrl}/api/drive/status`);
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.success, false);
  assert.match(body.message, /authentication required/i);
});
