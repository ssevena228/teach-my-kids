import assert from "node:assert/strict";
import test from "node:test";
import { createTeacherStatusNotifier } from "./teacher-approval.service.js";

test("teacher status transitions notify once and do not create credentials for rejected or suspended profiles", async () => {
  const statuses = [];
  const notify = createTeacherStatusNotifier({ sendStatus: async (teacher, status) => { statuses.push(status); return { status: "sent" }; }, createInvitation: async () => assert.fail("Unexpected invitation") });
  for (const status of ["rejected", "suspended"]) {
    assert.deepEqual(await notify({ verificationStatus: status }, "pending_review", "admin"), { status: "sent" });
    assert.equal(await notify({ verificationStatus: status }, status, "admin"), null);
  }
  assert.deepEqual(statuses, ["rejected", "suspended"]);
  assert.equal(await notify({ verificationStatus: "pending_review" }, "rejected", "admin"), null);
});

test("approval preserves access restrictions and notification failure does not undo a status update", async () => {
  const restricted = createTeacherStatusNotifier({ findAccount: async () => ({ accessStatus: "suspended" }), createInvitation: async () => assert.fail("Restricted access restored") });
  assert.deepEqual(await restricted({ verificationStatus: "verified" }, "pending_review", "admin"), { status: "access_restricted" });
  const failing = createTeacherStatusNotifier({ sendStatus: async () => { throw new Error("Unavailable"); } });
  assert.deepEqual(await failing({ verificationStatus: "rejected" }, "pending_review", "admin"), { status: "failed" });
});
