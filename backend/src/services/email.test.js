import assert from "node:assert/strict";
import test from "node:test";
import { createEmailService } from "./email.service.js";

const profile = { fullName: "Test Person", email: "person@example.com" };
test("student and teacher confirmations explain the correct next step", async () => {
  const messages = [];
  const service = createEmailService({ transport: { sendMail: async (mail) => { messages.push(mail); return {}; } }, from: "team@example.com", clientUrl: "https://grow.example" });
  for (const role of ["teacher", "student"]) assert.equal((await service.sendRegistrationConfirmation(role, profile)).status, "sent");
  assert.equal(messages[0].to, profile.email);
  assert.match(messages[0].text, /review/);
  assert.match(messages[1].text, /tuition request/);
  assert.doesNotMatch(messages[1].text, /approved/);
});
test("approval mail contains the trusted frontend URL, encoded token, portal ID and expiry", async () => {
  let message;
  const service = createEmailService({ transport: { sendMail: async (mail) => { message = mail; return {}; } }, from: "team@example.com", clientUrl: "https://grow.example" });
  await service.sendPortalInvitation("teacher", profile, { loginId: "GW-T123" }, "token+/?", { approved: true });
  assert.match(message.subject, /approved/);
  assert.ok(message.text.includes("https://grow.example/portal/activate?token=token%2B%2F%3F"));
  assert.match(message.text, /GW-T123/);
  assert.match(message.text, /24 hours/);
});
test("unconfigured, rejected and unavailable email do not throw after a registration save", async () => {
  assert.equal((await createEmailService({}).sendRegistrationConfirmation("student", profile)).status, "not_configured");
  for (const sendMail of [async () => ({ rejected: [profile.email] }), async () => { throw new Error("SMTP unavailable"); }]) {
    const service = createEmailService({ transport: { sendMail }, from: "team@example.com" });
    assert.equal((await service.sendRegistrationConfirmation("student", profile)).status, "failed");
  }
});

test("emails use current branding, inline logos and escaped HTML without changing sender address", async () => {
  const messages = [];
  let brandName = "Teach My Kids";
  const service = createEmailService({
    transport: { sendMail: async (mail) => { messages.push(mail); return {}; } },
    from: "Old name <team@example.com>", clientUrl: "https://school.example",
    getBranding: async () => ({ brandName, logo: { content: Buffer.from("test image"), contentType: "image/png" } }),
  });
  await service.sendPortalInvitation("teacher", { ...profile, fullName: '<img src=x onerror="alert(1)">' }, { loginId: "TMK-T-123" }, "test-token", { approved: true });
  const mail = messages[0];
  assert.equal(mail.subject, "Teach My Kids: Your teacher profile is approved");
  assert.deepEqual(mail.from, { name: "Teach My Kids", address: "team@example.com" });
  assert.match(mail.text, /Teach My Kids Team/);
  assert.doesNotMatch(mail.text + mail.html + mail.subject, /Grow Wing/);
  assert.match(mail.html, /&lt;img src=x/);
  assert.doesNotMatch(mail.html, /<img src=x/);
  assert.match(mail.html, /cid:site-brand-logo/);
  assert.equal(mail.attachments[0].cid, "site-brand-logo");
  assert.match(mail.html, /https:\/\/school.example\/portal\/activate\?token=test-token/);
  brandName = "Updated School";
  await service.sendRegistrationConfirmation("student", profile);
  assert.match(messages[1].subject, /^Updated School:/);
  assert.match(messages[1].text, /Updated School Team/);
});

test("missing logo preserves readable HTML and plain-text emails", async () => {
  let message;
  const service = createEmailService({ transport: { sendMail: async (mail) => { message = mail; return {}; } }, from: "School <team@example.com>", getBranding: async () => ({ brandName: "My School" }) });
  assert.equal((await service.sendRegistrationConfirmation("teacher", profile)).status, "sent");
  assert.match(message.html, /My School/);
  assert.match(message.text, /My School/);
  assert.equal(message.attachments, undefined);
  assert.doesNotMatch(message.html, /cid:/);
});

test("rejection and suspension use the common branding without setup links or private notes", async () => {
  const messages = [];
  const service = createEmailService({ transport: { sendMail: async (mail) => { messages.push(mail); return {}; } }, from: "team@example.com", getBranding: async () => ({ brandName: "Test School" }) });
  const teacher = { ...profile, internalNotes: "Private administrative reason" };
  for (const status of ["rejected", "suspended"]) assert.equal((await service.sendTeacherStatusNotification(teacher, status)).status, "sent");
  assert.match(messages[0].subject, /not approved/);
  assert.match(messages[1].subject, /suspended/);
  for (const message of messages) {
    assert.match(message.subject, /^Test School:/);
    assert.match(message.html, /Teacher profile update/);
    assert.match(message.text, /Test School Team/);
    assert.doesNotMatch(message.html + message.text, /portal\/activate|Set your password|Private administrative reason/);
  }
  await service.sendPortalSuspensionNotification("student", profile);
  assert.match(messages[2].text, /student portal/);
  assert.match(messages[2].html, /Portal access update/);
});
