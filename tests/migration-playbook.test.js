const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { checkPlaybook } = require('../scripts/check-playbook.js');

const root = path.join(__dirname, '..', 'playbook');
const file = path.join(root, 'onboarding', 'customer-migration-playbook.md');
const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

test('the migration playbook has every section a migration needs, in order', () => {
  const heads = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  assert.deepStrictEqual(heads, ['Who Does What', 'Timeline', 'Before The Move', 'Moving The Data', 'Training Plan', 'Go-Live Day', 'Adoption Signals', 'If Something Goes Wrong', 'How We Know It Worked']);
});

test('the timeline covers the days the adoption signals are checked', () => {
  const timeline = text.split('## Timeline')[1].split('## ')[0];
  for (const row of ['Day 0', 'Day 30', 'Day 90']) assert.ok(timeline.includes(row), `${row} is missing from the timeline`);
  const signals = text.split('## Adoption Signals')[1].split('## ')[0];
  assert.match(signals, /\| Signal \| Day 30 \| Day 90 \|/);
});

test('every role in the table says what it owns, in more than a word or two', () => {
  const rows = text.split('## Who Does What')[1].split('## ')[0].split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| Role') && !l.startsWith('| ---'));
  assert.strictEqual(rows.length, 4);
  for (const r of rows) assert.ok(r.split('|')[2].trim().length > 10, `a role owns nothing: ${r}`);
});

test('the playbook links to guides that exist, and the discovery guide points to it', () => {
  const r = checkPlaybook(root);
  assert.deepStrictEqual(r.errors, []);
  const discovery = fs.readFileSync(path.join(root, 'onboarding', 'discovery-call-guide.md'), 'utf8');
  assert.ok(discovery.includes('customer-migration-playbook.md'));
});

test('saved filters are never promised as shared, because the 4.2 release note says they are private', () => {
  assert.doesNotMatch(text, /shared (saved )?filters?/i);
  assert.match(text, /private to the person who makes them/);
});
