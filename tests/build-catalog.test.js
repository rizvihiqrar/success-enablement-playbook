const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { buildCatalog, firstParagraph } = require('../scripts/build-catalog.js');

const script = path.join(__dirname, '..', 'scripts', 'build-catalog.js');
const guide = (owner, date, title, body) => `---\nowner: ${owner}\nlast_reviewed: ${date}\napplies_to: Tasklane 4.2\n---\n\n# ${title}\n\n${body}\n`;

function tempPlaybook() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-'));
  fs.mkdirSync(path.join(dir, 'release-notes'));
  fs.mkdirSync(path.join(dir, 'knowledge-base'));
  fs.mkdirSync(path.join(dir, 'troubleshooting'));
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '# Changelog\n');
  fs.writeFileSync(path.join(dir, 'release-notes', 'README.md'), '# Folder page\n');
  fs.writeFileSync(path.join(dir, 'release-notes', 'a.md'), guide('A', '2026-11-01', 'Older Note', 'Released 2026-11-01.\n\nWhat changed for customers, in one sentence that is long enough.'));
  fs.writeFileSync(path.join(dir, 'knowledge-base', 'b.md'), '---\ntitle: Front Matter Title\nowner: B\nlast_reviewed: 2026-12-01\napplies_to: Tasklane 4.1\ndescription: Set by hand.\n---\n\n# Ignored Heading\n\nIgnored body paragraph that is long enough to count.\n');
  fs.writeFileSync(path.join(dir, 'troubleshooting', 'c.md'), guide('C', '2026-12-01', 'Alpha Guide', '- a list first\n\nThe real [first](x.md) paragraph with **bold** text, long enough to keep.'));
  return dir;
}

test('every guide is listed once, folder READMEs and the changelog are not, newest first', () => {
  const c = buildCatalog(tempPlaybook());
  assert.strictEqual(c.count, 3);
  assert.deepStrictEqual(c.guides.map((g) => g.title), ['Alpha Guide', 'Front Matter Title', 'Older Note']);
  assert.deepStrictEqual(c.topics, ['Knowledge base', 'Release notes', 'Troubleshooting']);
});

test('topic label, version and links come from the folder, applies_to and path', () => {
  const g = buildCatalog(tempPlaybook()).guides;
  const kb = g.find((x) => x.title === 'Front Matter Title');
  assert.strictEqual(kb.topic, 'Knowledge base');
  assert.strictEqual(kb.version, '4.1');
  assert.strictEqual(kb.description, 'Set by hand.');
  assert.strictEqual(kb.path, 'playbook/knowledge-base/b.md');
  assert.ok(kb.url.endsWith('/blob/main/playbook/knowledge-base/b.md'));
});

test('the description is the first real paragraph: no list, no markup, not a one-line stub', () => {
  assert.strictEqual(firstParagraph('# T\n\n- item\n\nThe real [first](x.md) paragraph with **bold** text, long enough to keep.\n\nSecond.'), 'The real first paragraph with bold text, long enough to keep.');
  assert.strictEqual(firstParagraph('# T\n\nReleased 2026-11-01.\n\n## Heading\n\nThis second paragraph is the useful one here.'), 'This second paragraph is the useful one here.');
});

test('--check passes on a fresh file, fails after a guide is added, and exits 2 for a missing folder', () => {
  const dir = tempPlaybook();
  const out = path.join(dir, '..', path.basename(dir) + '.json');
  const run = (...a) => spawnSync('node', [script, '--root', dir, '--out', out, ...a], { encoding: 'utf8' });
  assert.strictEqual(run('--check').status, 1, 'a missing file is out of date');
  assert.strictEqual(run().status, 0);
  assert.strictEqual(run('--check').status, 0);
  fs.writeFileSync(path.join(dir, 'troubleshooting', 'd.md'), guide('D', '2026-12-02', 'New Guide', 'A brand new guide that the catalog has not seen yet.'));
  const stale = run('--check');
  assert.strictEqual(stale.status, 1);
  assert.match(stale.stderr, /out of date/);
  assert.strictEqual(spawnSync('node', [script, '--root', path.join(dir, 'nope'), '--out', out], { encoding: 'utf8' }).status, 2);
});

test('the checked-in docs/catalog.json matches the guides in playbook/ (run: npm run catalog)', () => {
  const r = spawnSync('node', [script, '--check'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
});

test('the catalog covers every guide file in the repo', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  const root = path.join(__dirname, '..', 'playbook');
  const files = walk(root).filter((f) => f.endsWith('.md') && path.basename(f) !== 'README.md' && path.basename(f) !== 'CHANGELOG.md');
  const c = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'catalog.json'), 'utf8'));
  assert.strictEqual(c.count, files.length);
  assert.strictEqual(c.guides.length, files.length);
});
