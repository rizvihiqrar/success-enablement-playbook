const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const assets = path.join(__dirname, '..', 'docs', 'assets');
const manifest = JSON.parse(fs.readFileSync(path.join(assets, 'VENDORED.json'), 'utf8'));
const css = fs.readFileSync(path.join(assets, 'site.css'), 'utf8');

test('the manifest says where the copied portfolio files came from', () => {
  assert.match(manifest.source.repo, /rizvihiqrar\.github\.io/);
  assert.match(manifest.source.commit, /^[0-9a-f]{7,}$/);
  assert.match(manifest.source.copied_on, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(Object.keys(manifest.files).includes('site.css'));
});

test('each copied file is exactly as copied (change it on purpose: copy again, then update the hash)', () => {
  for (const [file, hash] of Object.entries(manifest.files)) {
    const got = crypto.createHash('sha256').update(fs.readFileSync(path.join(assets, file))).digest('hex');
    assert.strictEqual(got, hash, `${file} differs from the copy recorded in VENDORED.json`);
  }
});

test('the copied stylesheet still carries the portfolio colours', () => {
  const block = (sel) => {
    const m = new RegExp(`${sel.replace(/[[\]]/g, '\\$&')}\\{([^}]*)\\}`).exec(css);
    assert.ok(m, `${sel} block not found in site.css`);
    return m[1];
  };
  const dark = block(':root[data-theme=dark]');
  const light = block(':root');
  for (const [token, value] of Object.entries(manifest.tokens.dark)) assert.ok(dark.includes(`${token}:${value}`), `dark ${token} should be ${value}`);
  for (const [token, value] of Object.entries(manifest.tokens.light)) assert.ok(light.includes(`${token}:${value}`), `light ${token} should be ${value}`);
});

test('the page links the copied stylesheet and fonts, with nothing loaded from another site', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'docs', 'index.html'), 'utf8');
  assert.ok(html.includes('href="assets/site.css"'));
  const loaded = [...html.matchAll(/<(?:link|script|img)[^>]*\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(loaded.length >= 4);
  for (const u of loaded) assert.ok(!/^(https?:)?\/\//.test(u), `${u} is loaded from another site`);
  assert.doesNotMatch(css, /url\((?!["']?(?:fonts\/|data:))[^)]*\)/, 'site.css should only load the copied fonts and inline pictures');
});

test('the page has no inline script, style or event handler that a strict content security policy would block', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'docs', 'index.html'), 'utf8');
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)[^>]*>/i);
  assert.doesNotMatch(html, /<style[\s>]/i);
  assert.doesNotMatch(html, /\sstyle="/i);
  assert.doesNotMatch(html, /\son[a-z]+="/i);
  assert.match(html, /Content-Security-Policy/);
});
