import assert from "node:assert/strict";
import test from "node:test";
import { createStudentAssignmentNotifier } from "./student-notification.service.js";
import { createEmailService } from "./email.service.js";
const assignment = { status: "tutor_assigned", studentEnquiryId: { email: "parent@example.com", fullName: "Student" }, tutorId: { fullName: "Teacher <One>" }, tuitionStartedAt: "2026-10-21" };

test("assignment creation and tuition transitions notify; repeated saves do not", async () => {
  const sent = [];
  const notify = createStudentAssignmentNotifier({ send: async (value, status) => { sent.push(status); return { status: "sent" }; } });
  await notify(assignment);
  await notify({ ...assignment, status: "demo_scheduled" });
  await notify({ ...assignment, status: "tuition_started" }, "demo_completed");
  assert.equal(await notify(assignment, "tutor_assigned"), null);
  assert.equal(await notify({ ...assignment, status: "tuition_started" }, "tuition_started"), null);
  assert.equal(await notify({ ...assignment, status: "demo_scheduled" }, "tutor_assigned"), null);
  assert.deepEqual(sent, ["teacher_assigned", "teacher_assigned", "tuition_started"]);
});
test("missing recipient and delivery failure do not throw", async () => {
  const notify = createStudentAssignmentNotifier({ send: async () => { throw new Error("SMTP down"); } });
  assert.deepEqual(await notify({ ...assignment, studentEnquiryId: {} }), { status: "missing_recipient" });
  assert.deepEqual(await notify(assignment), { status: "failed" });
});
test("email targets student, escapes names, includes start date, and reports absent SMTP", async () => {
  const messages = [];
  const service = createEmailService({ transport: { sendMail: async (mail) => { messages.push(mail); return { rejected: [] }; } }, from: "School <school@example.com>", clientUrl: "https://example.com" });
  await service.sendStudentAssignmentNotification(assignment, "teacher_assigned");
  await service.sendStudentAssignmentNotification(assignment, "tuition_started");
  assert.equal(messages[0].to, "parent@example.com");
  assert.match(messages[0].html, /Teacher &lt;One&gt;/);
  assert.match(messages[1].text, /21 October 2026/);
  assert.doesNotMatch(messages[1].html, /tutorFee|platformMargin|Commission/);
  assert.deepEqual(await createEmailService({ transport: null }).sendStudentAssignmentNotification(assignment, "teacher_assigned"), { status: "not_configured" });
});
