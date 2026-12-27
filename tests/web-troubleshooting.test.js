const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { checkPlaybook } = require('../scripts/check-playbook.js');

const root = path.join(__dirname, '..', 'playbook');
const text = fs.readFileSync(path.join(root, 'troubleshooting', 'web-troubleshooting-for-support.md'), 'utf8').replace(/\r\n/g, '\n');

test('the guide has its sections in order, and three cases', () => {
  const heads = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  assert.deepStrictEqual(heads, ['Open The Tools', 'What Each Tab Tells You', 'Three Cases', 'What To Copy Into The Bug Report', "Keep The Customer's Data Safe", 'If You Still Cannot Tell']);
  assert.deepStrictEqual([...text.matchAll(/^### (.+)$/gm)].map((m) => m[1].split(':')[0]), ['Case 1', 'Case 2', 'Case 3']);
});

test('every case says what the customer saw, what it means, and what to write down or copy', () => {
  const cases = text.split('## Three Cases')[1].split('\n## ')[0].split('### ').slice(1);
  assert.strictEqual(cases.length, 3);
  for (const c of cases) {
    assert.match(c, /What the customer saw:/);
    assert.match(c, /What it means:/);
    assert.match(c, /Write down|Copy the|Include it/);
  }
});

test('the bug report table asks for the six things an engineer needs', () => {
  const table = text.split('## What To Copy Into The Bug Report')[1].split('\n## ')[0];
  const rows = table.split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| Item') && !l.startsWith('| ---'));
  assert.strictEqual(rows.length, 6);
  for (const word of ['Time', 'Browser', 'Request address', 'Console error']) assert.ok(table.includes(word), `${word} is missing`);
});

test('the guide tells people never to paste a cookie, token or password', () => {
  assert.match(text, /Never paste a cookie, a token or a password/);
});

test('the guide is linked from the reminders guide and the changelog, and every link resolves', () => {
  const r = checkPlaybook(root);
  assert.deepStrictEqual(r.errors, []);
  assert.ok(fs.readFileSync(path.join(root, 'troubleshooting', 'reminders-not-arriving.md'), 'utf8').includes('web-troubleshooting-for-support.md'));
  assert.ok(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes('web-troubleshooting-for-support.md'));
});
