// Every playbook folder has a README.md that lists what is in the folder, links back to the root README,
// and only links to files that exist. These rules keep the folder view on GitHub useful.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FOLDERS = ['ai-use', 'compliance', 'knowledge-base', 'leadership', 'onboarding', 'product', 'projects', 'release-notes', 'troubleshooting'];
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const links = (text) => [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).filter((l) => !/^(https?:|#|mailto:)/.test(l));

test('every playbook folder has a README.md', () => {
  const dirs = fs.readdirSync(path.join(ROOT, 'playbook'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  assert.deepStrictEqual(dirs, FOLDERS);
  for (const f of FOLDERS) assert.ok(fs.existsSync(path.join(ROOT, 'playbook', f, 'README.md')), `${f}/README.md is missing`);
});

test('each folder README links back to the root README and every link resolves', () => {
  for (const f of FOLDERS) {
    const rel = `playbook/${f}/README.md`;
    const text = read(rel);
    assert.ok(text.includes('](../../README.md)'), `${rel} has no link back to the root README`);
    for (const l of links(text)) {
      const target = path.resolve(ROOT, path.dirname(rel), decodeURIComponent(l.split('#')[0]));
      assert.ok(fs.existsSync(target), `${rel}: broken link to ${l}`);
    }
  }
});

test('each folder README mentions every file in its folder', () => {
  for (const f of FOLDERS) {
    const text = read(`playbook/${f}/README.md`);
    const entries = fs.readdirSync(path.join(ROOT, 'playbook', f)).filter((n) => n !== 'README.md');
    for (const n of entries) assert.ok(text.includes(n), `playbook/${f}/README.md does not mention ${n}`);
  }
});

test('the root README links to every folder README', () => {
  const root = read('README.md');
  for (const f of FOLDERS) assert.ok(root.includes(`](playbook/${f}/README.md)`), `root README does not link to ${f}`);
});

test('each folder README starts with a banner image whose file exists and has alt text', () => {
  for (const f of FOLDERS) {
    const rel = `playbook/${f}/README.md`;
    const first = read(rel).split(/\r?\n/)[0];
    const m = first.match(/^\[?!\[([^\]]+)\]\(([^)\s]+\.svg)\)/);
    assert.ok(m, `${rel} must start with a banner image that has alt text`);
    const target = path.resolve(ROOT, path.dirname(rel), m[2]);
    assert.ok(fs.existsSync(target), `${rel}: banner file ${m[2]} does not exist`);
    assert.ok(fs.readFileSync(target, 'utf8').trimStart().startsWith('<svg'), `${rel}: banner is not an SVG`);
  }
});
