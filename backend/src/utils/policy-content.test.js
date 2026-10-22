import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodePolicy, encodePolicy, policyError } from './policy-content.js';

test('legacy plain text remains unchanged', () => {
  assert.equal(decodePolicy('Our existing policy'), 'Our existing policy');
  assert.equal(decodePolicy(null), '');
  assert.equal(decodePolicy('policy:v1:invalid'), 'policy:v1:invalid');
});
test('HTML, CSS and plain text drafts round trip together', () => {
  const policy = { mode: 'html', text: 'Old text', html: '<h2>Terms</h2>', css: 'h2 {color:red}' };
  assert.deepEqual(decodePolicy(encodePolicy(policy)), policy);
  assert.equal(policyError(policy), false);
  assert.equal(policyError({ ...policy, mode: 'script' }), true);
  assert.equal(policyError({ ...policy, css: null }), true);
  assert.equal(policyError({ ...policy, html: 'x'.repeat(20001) }), true);
  assert.equal(policyError({ ...policy, text: 'अ'.repeat(20000), html: 'अ'.repeat(20000) }), true);
});

test('optional JavaScript round trips and rejects invalid or oversized values', () => {
  const policy = { mode: 'html', text: '', html: '<button>Open</button>', css: '', js: 'document.querySelector("button").hidden = true;' };
  assert.deepEqual(decodePolicy(encodePolicy(policy)), policy);
  assert.equal(policyError(policy), false);
  assert.equal(policyError({ ...policy, js: {} }), true);
  assert.equal(policyError({ ...policy, js: 'x'.repeat(20001) }), true);
});

test('malformed stored objects remain plain text instead of crashing public pages', () => {
  for (const value of ['policy:v1:{"mode":"html"}', 'policy:v1:null', 'policy:v1:[]', 'policy:v1:{"mode":"text","text":42}']) assert.equal(decodePolicy(value), value);
});
test('null JavaScript is rejected while omitted JavaScript remains compatible', () => {
  const policy = { mode: 'html', text: '', html: '<p>Hello</p>', css: '' };
  assert.equal(policyError(policy), false);
  assert.equal(policyError({ ...policy, js: null }), true);
});
