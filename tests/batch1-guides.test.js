// Structure checks for the leadership, product, projects and compliance guides, so a missing part fails the build.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const GUIDES = [
  'playbook/leadership/escalation-coaching.md',
  'playbook/product/roadmap-discovery-writeup.md',
  'playbook/product/trade-off-writeups.md',
  'playbook/projects/statement-of-work-template.md',
  'playbook/projects/change-request-template.md',
  'playbook/projects/example-statement-of-work.md',
  'playbook/compliance/training-compliance-audit.md',
  'playbook/compliance/training-audit-checklist.md',
];
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const BANNED = /\b(made up|made-up|invented|seeded|planted)\b/i;

for (const rel of GUIDES) {
  test(`${rel} has Overview first, an AI-draft note, mock wording, Title Case headings and no banned words`, () => {
    const text = read(rel);
    const h2 = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    assert.strictEqual(h2[0], 'Overview', 'first H2 must be Overview');
    assert.match(text, /Drafted with an AI assistant/, 'missing AI-draft note');
    assert.match(text, /\b(mock|illustrative)\b/i, 'missing mock wording');
    assert.doesNotMatch(text, BANNED);
    for (const m of text.matchAll(/^#{1,3} (.+)$/gm)) {
      const words = m[1].replace(/\(.*?\)/g, '').split(/\s+/).filter(Boolean);
      for (const w of words) {
        if (/^(a|an|and|as|at|for|in|of|on|or|the|to|with|by|is|not)$/.test(w) && w !== words[0]) continue;
        assert.match(w, /^[^a-z]/, `heading not in Title Case: ${m[1]}`);
      }
    }
  });
  test(`${rel} is listed in the README and the changelog`, () => {
    const name = path.basename(rel);
    assert.ok(read('README.md').includes(name), 'not in README.md');
    assert.ok(read('playbook/CHANGELOG.md').includes(name), 'not in CHANGELOG.md');
  });
}

test('the README page count matches the number of guides the checks read', () => {
  const count = (dir) => fs.readdirSync(dir, { withFileTypes: true }).reduce((n, e) => {
    const full = path.join(dir, e.name);
    return n + (e.isDirectory() ? count(full) : e.name.endsWith('.md') && e.name !== 'CHANGELOG.md' && e.name !== 'README.md' ? 1 : 0);
  }, 0);
  const pages = count(path.join(ROOT, 'playbook'));
  assert.match(read('README.md'), new RegExp(`The result on the ${pages} pages today`));
});
