import assert from "node:assert/strict";
import test from "node:test";
import { databaseSslOptions } from "./db-ssl.js";
const pem = "-----BEGIN CERTIFICATE-----\ntest\n-----END CERTIFICATE-----";
test("local MySQL remains non-TLS unless explicitly enabled", () => {
  assert.equal(databaseSslOptions({}), undefined);
  assert.equal(databaseSslOptions({ enabled: "false" }), undefined);
});
test("hosted MySQL verifies certificates and hostname with inline or file CA", () => {
  const options = databaseSslOptions({ enabled: "true", ca: pem.replaceAll("\n", "\\n") });
  assert.equal(options.ca, pem);
  assert.equal(options.rejectUnauthorized, true);
  assert.equal(options.verifyIdentity, true);
  assert.equal(options.minVersion, "TLSv1.2");
  assert.deepEqual(databaseSslOptions({ enabled: "true", caFile: "/test/ca.pem" }, (file) => { assert.equal(file, "/test/ca.pem"); return pem; }), options);
});
test("invalid or ambiguous database TLS configuration fails closed", () => {
  for (const input of [{enabled:"yes"}, {enabled:"false",ca:pem}, {caFile:"/test/ca.pem"}, {enabled:"true",ca:"invalid"}, {enabled:"true",ca:pem,caFile:"/test/ca.pem"}]) assert.throws(() => databaseSslOptions(input));
  assert.equal(databaseSslOptions({enabled:"true"}).rejectUnauthorized, true);
});
