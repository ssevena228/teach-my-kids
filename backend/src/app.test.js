import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import app from "./app.js";
import { env } from "./config/env.js";
import { redisClient } from "./config/redis.js";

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
  assert.equal(body.checks.cache, !env.redisUrl || redisClient?.isReady === true);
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

test("portal dashboard requires an approved authenticated account", async () => {
  const response = await fetch(`${baseUrl}/api/portal/dashboard`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.success, false);
});

test("portal notifications cannot be read without an authenticated portal account", async () => {
  const response = await fetch(`${baseUrl}/api/portal/notifications`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.success, false);
});

test("portal activation rejects weak passwords before database access", async () => {
  const response = await fetch(`${baseUrl}/api/portal/auth/activate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: "invalid-token", password: "weak", confirmPassword: "weak" }),
  });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.match(body.message, /uppercase/i);
});

test("portal login rejects an invalid role before database access", async () => {
  const response = await fetch(`${baseUrl}/api/portal/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ role: "admin", identifier: "TMK-S-ABC123", password: "ValidPassword1" }),
  });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.match(body.message, /valid portal role/i);
});

test("teacher availability cannot be changed without a portal session", async () => {
  const response = await fetch(`${baseUrl}/api/portal/teacher/availability`, {
    method: "PATCH", headers: { "content-type": "application/json" },
    body: JSON.stringify({ availabilityStatus: "available" }),
  });
  assert.equal(response.status, 401);
});

test("finance preview requires admin authentication", async () => {
  const response = await fetch(`${baseUrl}/api/admin-management/assignments/calculate-finance`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ agreedFee: 3500, tutorFee: 2500 }),
  });
  assert.equal(response.status, 401);
});

test("financial management reads and writes require admin authentication", async () => {
  for (const [path, method] of [["/overview", "GET"], ["/bills", "GET"], ["/transactions", "GET"], ["/receipts", "POST"], ["/bills/preview", "POST"]]) {
    const response = await fetch(`${baseUrl}/api/finance${path}`, { method, ...(method === "POST" ? { headers: { "content-type": "application/json" }, body: "{}" } : {}) });
    assert.equal(response.status, 401);
  }
});


test("permanent profile deletion requires admin authentication", async () => {
  for (const kind of ["students", "tutors"]) {
    const response = await fetch(`${baseUrl}/api/admin-management/${kind}/aaaaaaaaaaaaaaaaaaaaaaaa/permanent`, {
      method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ confirmation: "DELETE" }),
    });
    assert.equal(response.status, 401);
  }
});

test("legacy resume URLs never expose files or directory contents", async () => {
  for (const path of ["/uploads/resumes", "/uploads/resumes/example.pdf", "/uploads/resumes/example.docx"]) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 404);
  }
});
