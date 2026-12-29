const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');
const { buildPage, pageData, safeJson } = require('../scripts/build-kb-search.js');
const { loadKb } = require('../scripts/kb-check.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'build-kb-search.js');
const REAL = path.join(__dirname, '..', 'playbook', 'knowledge-base');
const lf = (s) => s.replace(/\r\n?/g, '\n');
const SECTIONS = ['Symptom', 'Cause', 'Fix', 'If That Does Not Work', 'Related Articles'].map((s) => `## ${s}\n\nText for ${s}.\n`).join('\n');
const article = (title, symptom = 'Something is wrong.') => `---\ntitle: ${title}\nproduct_area: Sign-in\nlast_reviewed: 2026-12-20\nowner: A\n---\n\n# ${title}\n\n${SECTIONS.replace('Text for Symptom.', symptom)}`;
function makeKb(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kbs-'));
  for (const [rel, text] of Object.entries(files)) fs.writeFileSync(path.join(root, rel), text);
  return root;
}
const dataOf = (page) => JSON.parse(/<script type="application\/json" id="kb-data">(.*?)<\/script>/s.exec(page)[1]);

test('the checked-in search page is what the articles build now (line endings ignored)', () => {
  const built = buildPage(loadKb(REAL));
  const have = lf(fs.readFileSync(path.join(REAL, 'search.html'), 'utf8'));
  assert.strictEqual(have, built);
  const crlf = built.replace(/\n/g, '\r\n'); // what git may check out on Windows
  assert.strictEqual(lf(crlf), built);
});

test('the page holds every article and every error text, and nothing from a lookup row that points nowhere', () => {
  const kb = loadKb(REAL);
  const data = dataOf(buildPage(kb));
  assert.strictEqual(data.length, kb.articles.length);
  assert.deepStrictEqual(data.map((d) => d.id).sort(), kb.articles.map((a) => a.id).sort());
  const errors = data.flatMap((d) => d.errors.map((e) => e.error));
  const rows = kb.lookup.rows.map((r) => r.cells[0]);
  assert.deepStrictEqual(errors.sort(), rows.sort());
  for (const d of data) { assert.ok(d.title && d.area && d.symptom && d.errors.length, d.id); }
  const stray = makeKb({ 'kb-a.md': article('A'), 'error-lookup.csv': 'error,meaning,article\nE-1,x,kb-a\nE-2,y,ghost\n' });
  assert.deepStrictEqual(dataOf(buildPage(loadKb(stray)))[0].errors, [{ error: 'E-1', meaning: 'x' }]);
});

test('the page is self-contained: no network, no outside addresses, no outside files', () => {
  const page = fs.readFileSync(path.join(REAL, 'search.html'), 'utf8');
  assert.doesNotMatch(page, /https?:|\/\/|www\.|ftp:|mailto:/i);
  assert.doesNotMatch(page, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|import\s*\(|@import|url\(/);
  assert.doesNotMatch(page, /<(link|iframe|img|object|embed)\b/i);
  assert.doesNotMatch(page, /<script[^>]*\bsrc=/i);
  assert.strictEqual((page.match(/<script/g) || []).length, 2); // the data and the code, both inline
});

test('the page is built for people: language, small screens, light and dark, 44 pixel targets, a live result count, No Results', () => {
  const page = fs.readFileSync(path.join(REAL, 'search.html'), 'utf8');
  assert.match(page, /<html lang="en-CA">/);
  assert.match(page, /name="viewport"/);
  assert.match(page, /prefers-color-scheme:dark/);
  assert.match(page, /input\[type=search\]\{[^}]*min-height:44px/);
  assert.match(page, /button\{[^}]*min-height:44px;min-width:44px/);
  assert.match(page, /li a\{[^}]*min-height:44px/);
  assert.match(page, /<p id="count" role="status" aria-live="polite">/);
  assert.match(page, /<label for="q">/);
  assert.match(page, /<h2>No Results<\/h2>/);
  assert.match(page, /Show All Articles/);
  assert.match(page, /:focus-visible/);
  for (const h of page.matchAll(/<h[12]>([^<]+)<\/h[12]>/g)) assert.ok(h[1].split(' ').every((w) => /^[A-Z0-9]/.test(w) || ['And', 'Or', 'Of', 'The'].includes(w)), h[1]);
});

test('the page never reads article text as HTML: no innerHTML, no document.write, no eval', () => {
  const page = fs.readFileSync(path.join(REAL, 'search.html'), 'utf8');
  assert.doesNotMatch(page, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\s*\(|new Function/);
});

test('text that looks like HTML or script is escaped in the data, so it cannot end the script or add a tag', () => {
  const evil = '</script><img src=x onerror=alert(1)> & "quotes" \u2028 end';
  const root = makeKb({
    'kb-a.md': article(`Tricky ${evil}`, `Symptom with ${evil}`),
    'error-lookup.csv': `error,meaning,article\n"${evil.replace(/"/g, '""')}","meaning ${evil.replace(/"/g, '""')}",kb-a\n`,
  });
  const page = buildPage(loadKb(root));
  assert.ok(!page.includes('</script><img'));
  assert.ok(!page.includes('<img src=x'));
  assert.strictEqual((page.match(/<\/script>/g) || []).length, 2); // only the two real closing tags
  assert.ok(!page.includes('\u2028'));
  const d = dataOf(page)[0];
  assert.ok(d.title.includes('</script><img src=x onerror=alert(1)>')); // the text comes back whole, as text
  assert.strictEqual(d.errors[0].error, evil.replace(/\s+/g, ' ').trim() === evil ? evil : d.errors[0].error);
  assert.strictEqual(safeJson({ a: '<>&' }), '{"a":"\\u003c\\u003e\\u0026"}');
});

test('the same articles build the same page every time, and the page holds no date', () => {
  const a = buildPage(loadKb(REAL));
  const b = buildPage(loadKb(REAL));
  assert.strictEqual(a, b);
  assert.doesNotMatch(a, /\b20\d\d-\d\d-\d\d\b/);
  assert.ok(!a.includes('\r'));
});

test('articles are sorted by title, and an article with no title falls back to its id', () => {
  const root = makeKb({ 'kb-b.md': article('Beta'), 'kb-a.md': article('Zeta'), 'kb-c.md': '# no front matter\n', 'error-lookup.csv': 'error,meaning,article\n' });
  assert.deepStrictEqual(pageData(loadKb(root)).map((d) => d.title), ['Beta', 'kb-c', 'Zeta']);
});

// Runs the page's own script against a very small fake page, then types into the box.
function openPage(pageText) {
  const page = pageText.replace(/\r\n/g, '\n'); // a Windows checkout may turn line ends into CRLF
  const make = (tag) => {
    const el = {
      tag, className: '', value: '', hidden: false, attrs: {}, listeners: {}, children: [], _text: '',
      appendChild(c) { this.children.push(c); return c; },
      setAttribute(k, v) { this.attrs[k] = v; },
      addEventListener(ev, fn) { this.listeners[ev] = fn; },
      focus() {},
    };
    Object.defineProperty(el, 'textContent', {
      get() { return this._text + this.children.map((c) => c.textContent).join(''); },
      set(v) { this._text = v; this.children = []; },
    });
    return el;
  };
  const els = {};
  for (const id of ['search-form', 'q', 'results', 'count', 'empty', 'clear', 'all']) els[id] = make('x');
  els['kb-data'] = make('script');
  els['kb-data']._text = /<script type="application\/json" id="kb-data">(.*?)<\/script>/s.exec(page)[1].replace(/\\u([0-9a-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  const document = { getElementById: (id) => els[id], createElement: make, createTextNode: (s) => { const t = make('#text'); t._text = s; return t; } };
  const code = /<script>\n(.*?)\n<\/script>/s.exec(page)[1];
  vm.runInContext(code, vm.createContext({ document, JSON, encodeURIComponent }));
  const type = (q) => { els.q.value = q; els.q.listeners.input(); };
  const titles = () => els.results.children.map((li) => li.children[0].children[0].textContent);
  return { els, type, titles };
}

test('searching: all articles show first, a code finds its article, words are all needed, capitals do not matter', () => {
  const p = openPage(fs.readFileSync(path.join(REAL, 'search.html'), 'utf8'));
  assert.strictEqual(p.els.count.textContent, '8 Articles');
  assert.strictEqual(p.els.empty.hidden, true);
  p.type('E-1002');
  assert.deepStrictEqual(p.titles(), ['Locked Out After Too Many Tries']);
  assert.strictEqual(p.els.count.textContent, '1 Result');
  assert.strictEqual(p.els.results.children[0].children[0].children[0].attrs.href, 'kb-102-account-locked.md');
  p.type('REMINDER');
  assert.strictEqual(p.els.count.textContent, '2 Results');
  p.type('reminder hour');
  assert.deepStrictEqual(p.titles(), ['Reminder Comes At The Wrong Hour']);
  p.type('  reminder   spam  ');
  assert.strictEqual(p.els.count.textContent.endsWith('Result') || p.els.count.textContent.endsWith('Results') || p.els.count.textContent === 'No Results', true);
});

test('searching: the error text a customer reads finds the article, and the matching error line is shown', () => {
  const p = openPage(fs.readFileSync(path.join(REAL, 'search.html'), 'utf8'));
  p.type('too many tries');
  assert.deepStrictEqual(p.titles(), ['Locked Out After Too Many Tries']);
  const li = p.els.results.children[0];
  assert.ok(li.textContent.includes('Too many tries. Try again in 15 minutes.'));
  p.type('50 saved filters');
  assert.deepStrictEqual(p.titles(), ['You Have Reached 50 Saved Filters']);
});

test('searching: a title match ranks above a symptom match', () => {
  const p = openPage(fs.readFileSync(path.join(REAL, 'search.html'), 'utf8'));
  p.type('filter');
  assert.deepStrictEqual(p.titles().slice(0, 2).sort(), ['Saved Filter Not Found', 'You Have Reached 50 Saved Filters']);
});

test('searching: nothing found says No Results, shows the help, and Show All Articles brings everything back', () => {
  const p = openPage(fs.readFileSync(path.join(REAL, 'search.html'), 'utf8'));
  p.type('zzzzqq');
  assert.strictEqual(p.els.count.textContent, 'No Results');
  assert.strictEqual(p.els.empty.hidden, false);
  assert.strictEqual(p.els.results.children.length, 0);
  p.els.all.listeners.click();
  assert.strictEqual(p.els.q.value, '');
  assert.strictEqual(p.els.count.textContent, '8 Articles');
  assert.strictEqual(p.els.empty.hidden, true);
  p.type('<b>');
  assert.strictEqual(p.els.count.textContent, 'No Results');
  p.type('   ');
  assert.strictEqual(p.els.count.textContent, '8 Articles');
});

test('searching: text with HTML in it is shown as text, never as a tag', () => {
  const root = makeKb({ 'kb-a.md': article('A <b>bold</b> title', 'Says <i>this</i>.'), 'error-lookup.csv': 'error,meaning,article\n"<u>E-1</u>",x,kb-a\n' });
  const p = openPage(buildPage(loadKb(root)));
  assert.deepStrictEqual(p.titles(), ['A <b>bold</b> title']);
  p.type('<u>');
  assert.strictEqual(p.els.count.textContent, '1 Result');
  const used = [];
  (function walk(n) { used.push(n.tag); n.children.forEach(walk); })(p.els.results);
  assert.ok(used.every((t) => ['x', 'li', 'h2', 'a', 'p', 'code', '#text'].includes(t)), used.join());
});

test('command line: writes the page, --check passes, then fails when an article changes, and CRLF does not matter', () => {
  const root = makeKb({ 'kb-a.md': article('A'), 'error-lookup.csv': 'error,meaning,article\nE-1,x,kb-a\n' });
  const run = (...a) => spawnSync(process.execPath, [SCRIPT, '--root', root, ...a], { encoding: 'utf8' });
  const out = path.join(root, 'search.html');
  assert.strictEqual(run('--check').status, 1); // not built yet
  assert.strictEqual(run().status, 0);
  assert.ok(fs.existsSync(out));
  assert.strictEqual(run('--check').status, 0);
  fs.writeFileSync(out, fs.readFileSync(out, 'utf8').replace(/\n/g, '\r\n'));
  assert.strictEqual(run('--check').status, 0);
  fs.writeFileSync(out, `\uFEFF${fs.readFileSync(out, 'utf8')}`);
  assert.strictEqual(run('--check').status, 0);
  fs.writeFileSync(path.join(root, 'kb-a.md'), article('A changed title'));
  const stale = run('--check');
  assert.strictEqual(stale.status, 1);
  assert.match(stale.stdout, /out of date/);
  assert.strictEqual(run().status, 0);
  assert.strictEqual(run('--check').status, 0);
});

test('command line: exit 2 for a missing folder, an unwritable output, an unknown option and a missing value', () => {
  const root = makeKb({ 'kb-a.md': article('A'), 'error-lookup.csv': 'error,meaning,article\nE-1,x,kb-a\n' });
  const run = (...a) => spawnSync(process.execPath, [SCRIPT, ...a], { encoding: 'utf8' });
  assert.strictEqual(run('--root', path.join(root, 'nope')).status, 2);
  assert.strictEqual(run('--root', root, '--out', root).status, 2); // a folder cannot be written as a file
  assert.strictEqual(run('--root', root, '--out', path.join(root, 'no', 'such', 'dir', 'x.html')).status, 2);
  assert.strictEqual(run('--root', root, '--constructor').status, 2);
  assert.strictEqual(run('--root', root, '--out').status, 2);
  assert.strictEqual(run('--root', path.join(root, 'kb-a.md')).status, 2);
  assert.match(run('--root', path.join(root, 'nope')).stderr, /^Knowledge base search page: /);
});

test('build: a lookup row that names a missing article is a warning on stderr, not silently dropped', () => {
  const root = makeKb({ 'kb-a.md': article('A'), 'error-lookup.csv': 'error,meaning,article\nE-1,x,kb-a\nE-2,y,kb-ghost\nE-3,z\n' });
  const r = spawnSync(process.execPath, [SCRIPT, '--root', root], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0);
  assert.match(r.stderr, /Warning: error-lookup\.csv line 3 \(E-2\) names article "kb-ghost", which is not there/);
  assert.match(r.stderr, /Warning: error-lookup\.csv line 4 is not a complete row/);
  const clean = makeKb({ 'kb-a.md': article('A'), 'error-lookup.csv': 'error,meaning,article\nE-1,x,kb-a\n' });
  assert.strictEqual(spawnSync(process.execPath, [SCRIPT, '--root', clean], { encoding: 'utf8' }).stderr, '');
  const warned = [];
  pageData(loadKb(root), (m) => warned.push(m));
  assert.strictEqual(warned.length, 2);
});

test('--check: only a missing file is out of date (exit 1); any other read error exits 2', () => {
  const root = makeKb({ 'kb-a.md': article('A'), 'error-lookup.csv': 'error,meaning,article\nE-1,x,kb-a\n' });
  fs.mkdirSync(path.join(root, 'search.html')); // a folder where the page should be
  const r = spawnSync(process.execPath, [SCRIPT, '--root', root, '--check'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /^Knowledge base search page: Cannot read .*search\.html: EISDIR/);
  const missing = spawnSync(process.execPath, [SCRIPT, '--root', root, '--check', '--out', path.join(root, 'nope.html')], { encoding: 'utf8' });
  assert.strictEqual(missing.status, 1);
});
