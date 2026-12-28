const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { checkKb, resolveAsOf, parseArgs, parseCsv, parseDate, splitFrontMatter, InputError, REQUIRED_SECTIONS } = require('../scripts/kb-check.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'kb-check.js');
const AS_OF = '2026-12-28';
const SECTIONS = REQUIRED_SECTIONS.map((s) => `## ${s}\n\nPlain words.\n`).join('\n');
const FM = { title: 'Example', product_area: 'Sign-in', last_reviewed: '2026-12-20', owner: 'Iqrar Rizvi' };

// An article as text. `fields` replace or (as undefined) remove front matter fields; `body` replaces the sections.
function article(fields = {}, body = SECTIONS) {
  const f = { ...FM, ...fields };
  const lines = Object.entries(f).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${v}`);
  return `---\n${lines.join('\n')}\n---\n\n# ${f.title}\n\n${body}`;
}
const lookupOf = (...ids) => `error,meaning,article\n${ids.map((id) => `E-${id},meaning of ${id},kb-${id}`).join('\n')}\n`;
function makeKb(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-'));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}
// One article called a with the given text, and a lookup that names it.
const one = (text, extra = {}) => makeKb({ 'kb-a.md': text, 'error-lookup.csv': lookupOf('a'), ...extra });
const codes = (root, opts = {}) => checkKb({ root, asOf: AS_OF, ...opts }).problems.map((p) => p.code);
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

test('a clean knowledge base has no problems', () => {
  const root = one(article());
  const r = checkKb({ root, asOf: AS_OF });
  assert.deepStrictEqual(r.problems, []);
  assert.strictEqual(r.articles, 1);
});

test('the template is not treated as an article', () => {
  const root = one(article(), { 'article-template.md': 'no front matter at all' });
  assert.deepStrictEqual(codes(root), []);
});

test('a missing required section is found, for each of the five', () => {
  for (const s of REQUIRED_SECTIONS) {
    const body = REQUIRED_SECTIONS.filter((x) => x !== s).map((x) => `## ${x}\n\nText.\n`).join('\n');
    const p = checkKb({ root: one(article({}, body)), asOf: AS_OF }).problems;
    assert.deepStrictEqual(p.map((x) => [x.code, x.message]), [['missing-section', `has no "${s}" section`]], s);
  }
});

test('section names ignore capitals and extra spaces, and a section inside a code fence does not count', () => {
  const ok = SECTIONS.replace('## Cause', '##   CAUSE  ');
  assert.deepStrictEqual(codes(one(article({}, ok))), []);
  const fenced = SECTIONS.replace('## Cause\n\nPlain words.\n', '```\n## Cause\n```\n');
  assert.deepStrictEqual(codes(one(article({}, fenced))), ['missing-section']);
});

test('an empty section is found', () => {
  const body = SECTIONS.replace('## Fix\n\nPlain words.\n', '## Fix\n\n');
  assert.deepStrictEqual(codes(one(article({}, body))), ['empty-section']);
});

test('a missing front matter field is found, for each of the four, and an empty value counts as missing', () => {
  for (const f of ['title', 'product_area', 'last_reviewed', 'owner']) {
    const p = checkKb({ root: one(article({ [f]: undefined })), asOf: AS_OF }).problems;
    assert.deepStrictEqual(p.map((x) => [x.code, x.message]), [['missing-field', `front matter has no ${f}`]], f);
    const e = checkKb({ root: one(article({ [f]: '' })), asOf: AS_OF }).problems;
    assert.deepStrictEqual(e.map((x) => x.code), ['missing-field'], `${f} empty`);
  }
});

test('an article with no front matter block is one problem, not four', () => {
  const p = checkKb({ root: one(`# Title\n\n${SECTIONS}`), asOf: AS_OF }).problems;
  assert.deepStrictEqual(p.map((x) => x.message), ['has no front matter block']);
  const open = checkKb({ root: one(`---\ntitle: x\n\n# never closed\n${SECTIONS}`), asOf: AS_OF }).problems;
  assert.deepStrictEqual(open.map((x) => x.message), ['has no front matter block']);
});

test('the review date boundary: exactly 90 days old is fine, 91 is stale', () => {
  assert.deepStrictEqual(codes(one(article({ last_reviewed: '2026-09-29' }))), []);
  const p = checkKb({ root: one(article({ last_reviewed: '2026-09-28' })), asOf: AS_OF }).problems;
  assert.deepStrictEqual(p.map((x) => [x.code, x.message]), [['stale', 'last reviewed 91 days before 2026-12-28, more than 90']]);
});

test('--max-age changes the boundary, and 0 means only the as-of day itself is fine', () => {
  assert.deepStrictEqual(codes(one(article({ last_reviewed: '2026-12-21' })), { maxAge: 7 }), []);
  assert.deepStrictEqual(codes(one(article({ last_reviewed: '2026-12-20' })), { maxAge: 7 }), ['stale']);
  assert.deepStrictEqual(codes(one(article({ last_reviewed: '2026-12-28' })), { maxAge: 0 }), []);
  assert.deepStrictEqual(codes(one(article({ last_reviewed: '2026-12-27' })), { maxAge: 0 }), ['stale']);
});

test('the age is counted across a leap day and a year end', () => {
  const root = one(article({ last_reviewed: '2023-12-31' }));
  assert.deepStrictEqual(checkKb({ root, asOf: '2024-03-30', maxAge: 90 }).problems, []); // 31 Dec to 30 Mar of a leap year is 90 days
  assert.deepStrictEqual(checkKb({ root, asOf: '2024-03-31', maxAge: 90 }).problems.map((p) => p.code), ['stale']);
});

test('a review date that is not a real date is a problem of its own', () => {
  for (const d of ['2026-02-30', 'last Tuesday', '2026-1-5', '28/12/2026']) {
    assert.deepStrictEqual(codes(one(article({ last_reviewed: d }))), ['bad-date'], d);
  }
});

test('an image with no alt text, empty alt, or alt of only spaces is found; real alt text is fine', () => {
  const img = (alt) => makeKb({ 'kb-a.md': article({}, `${SECTIONS}\n![${alt}](pic.svg)\n`), 'error-lookup.csv': lookupOf('a'), 'pic.svg': '<svg/>' });
  assert.deepStrictEqual(codes(img('')), ['image-no-alt']);
  assert.deepStrictEqual(codes(img('   ')), ['image-no-alt']);
  assert.deepStrictEqual(codes(img('\t')), ['image-no-alt']);
  assert.deepStrictEqual(codes(img('A grey box')), []);
});

test('an html image needs alt text too', () => {
  const html = (tag) => makeKb({ 'kb-a.md': article({}, `${SECTIONS}\n${tag}\n`), 'error-lookup.csv': lookupOf('a'), 'pic.svg': '<svg/>' });
  assert.deepStrictEqual(codes(html('<img src="pic.svg">')), ['image-no-alt']);
  assert.deepStrictEqual(codes(html('<img src="pic.svg" alt="">')), ['image-no-alt']);
  assert.deepStrictEqual(codes(html('<img src="pic.svg" alt=" ">')), ['image-no-alt']);
  assert.deepStrictEqual(codes(html('<IMG SRC="pic.svg" ALT="A grey box">')), []);
});

test('an image file that is not there is found, once', () => {
  const root = one(article({}, `${SECTIONS}\n![A grey box](gone.svg)\n`));
  assert.deepStrictEqual(codes(root), ['broken-link']);
  assert.deepStrictEqual(checkKb({ root, asOf: AS_OF }).problems.map((p) => p.message), ['image file gone.svg is not there']);
});

test('links: to an article that exists is fine, with or without an anchor or a query', () => {
  const b = article({ title: 'B' });
  const root = makeKb({
    'kb-a.md': article({}, `${SECTIONS}\n[b](kb-b.md) [b](kb-b.md#fix) [b](kb-b.md?x=1#fix) [b](./kb-b.md) [b](kb-b.md "A title")\n`),
    'kb-b.md': b,
    'error-lookup.csv': lookupOf('a', 'b'),
  });
  assert.deepStrictEqual(codes(root), []);
});

test('links: to a missing article is found, also with an anchor', () => {
  const root = one(article({}, `${SECTIONS}\n[x](gone.md)\n[y](gone.md#fix)\n`));
  assert.deepStrictEqual(codes(root), ['missing-article', 'missing-article']);
});

test('links: to a missing file that is not an article is a broken link, and a link only to an anchor is not checked', () => {
  const root = one(article({}, `${SECTIONS}\n[form](form.pdf) [here](#fix)\n`));
  assert.deepStrictEqual(codes(root), ['broken-link']);
});

test('links: web, mail and protocol-relative links are not followed, and links in code are ignored', () => {
  const body = `${SECTIONS}\n[w](https://example.invalid/x.md) [m](mailto:a@example.invalid) [p](//example.invalid/x.md)\n\n\`[c](nope.md)\`\n\n\`\`\`\n[d](nope.md)\n\`\`\`\n`;
  assert.deepStrictEqual(codes(one(article({}, body))), []);
});

test('links: percent-coded names and sub-folders are found', () => {
  const root = makeKb({
    'kb-a.md': article({}, `${SECTIONS}\n![A grey box](images/grey%20box.svg)\n`),
    'images/grey box.svg': '<svg/>',
    'error-lookup.csv': lookupOf('a'),
  });
  assert.deepStrictEqual(codes(root), []);
});

test('CRLF files and files that start with a byte order mark give the same answer as plain files', () => {
  const plain = article();
  const crlf = plain.replace(/\n/g, '\r\n');
  const bom = `\uFEFF${plain}`;
  const both = `\uFEFF${crlf}`;
  for (const text of [crlf, bom, both]) {
    const root = makeKb({ 'kb-a.md': text, 'error-lookup.csv': `\uFEFF${lookupOf('a').replace(/\n/g, '\r\n')}` });
    assert.deepStrictEqual(codes(root), [], JSON.stringify(text.slice(0, 6)));
  }
  const bad = article({ owner: undefined }).replace(/\n/g, '\r\n');
  assert.deepStrictEqual(codes(one(`\uFEFF${bad}`)), ['missing-field']);
});

test('line numbers point at the line in the file', () => {
  const root = one(article({}, `${SECTIONS}\nsome text\n[x](gone.md)\n`));
  const p = checkKb({ root, asOf: AS_OF }).problems[0];
  const lines = fs.readFileSync(path.join(root, 'kb-a.md'), 'utf8').split('\n');
  assert.ok(lines[p.line - 1].includes('gone.md'));
});

test('lookup: a row that names no article is found, and so is an article that no row names', () => {
  const root = makeKb({ 'kb-a.md': article(), 'kb-b.md': article({ title: 'B' }), 'error-lookup.csv': 'error,meaning,article\nE-1,x,kb-a\nE-2,y,nope\n' });
  const p = checkKb({ root, asOf: AS_OF }).problems;
  assert.deepStrictEqual(p.map((x) => [x.file, x.line, x.code]), [['error-lookup.csv', 3, 'lookup-unknown-article'], ['kb-b.md', 1, 'not-in-lookup']]);
});

test('lookup: quoted cells with commas, quotes and line breaks are read as one cell', () => {
  const csv = 'error,meaning,article\n"Sorry, try again","He said ""no""",kb-a\n"two\nlines",x,kb-a\n';
  const root = one(article(), { 'error-lookup.csv': csv });
  assert.deepStrictEqual(codes(root), []);
  assert.deepStrictEqual(parseCsv(csv).map((r) => r.cells), [['error', 'meaning', 'article'], ['Sorry, try again', 'He said "no"', 'kb-a'], ['two\nlines', 'x', 'kb-a']]);
});

test('lookup: a wrong header, a short row, an empty error text and blank lines', () => {
  assert.deepStrictEqual(codes(one(article(), { 'error-lookup.csv': 'code,text,id\nE-1,x,kb-a\n' })), ['lookup-bad-row']);
  assert.deepStrictEqual(codes(one(article(), { 'error-lookup.csv': 'error,meaning,article\nE-1,a\nE-2,x,kb-a\n' })), ['lookup-bad-row']);
  assert.deepStrictEqual(codes(one(article(), { 'error-lookup.csv': 'error,meaning,article\n,x,kb-a\nE-2,x,kb-a\n' })), ['lookup-bad-row']);
  assert.deepStrictEqual(codes(one(article(), { 'error-lookup.csv': 'ERROR, Meaning ,Article\n\nE-2,x, kb-a \n\n' })), []);
  assert.deepStrictEqual(codes(one(article(), { 'error-lookup.csv': '' })), ['lookup-bad-row']);
});

test('lookup: a quote that never closes is bad input, not a problem list', () => {
  const root = one(article(), { 'error-lookup.csv': 'error,meaning,article\n"E-1,x,kb-a\n' });
  assert.throws(() => checkKb({ root, asOf: AS_OF }), InputError);
});

test('names that exist on every object (constructor, __proto__, toString) are only names', () => {
  const root = makeKb({
    'kb-constructor.md': article({ constructor: 'x', ['__proto__']: 'y', tostring: 'z' }),
    'kb-__proto__.md': article({ title: 'P' }),
    'error-lookup.csv': 'error,meaning,article\nE-1,x,kb-constructor\nE-2,y,kb-__proto__\nE-3,z,toString\n',
  });
  const p = checkKb({ root, asOf: AS_OF }).problems;
  assert.deepStrictEqual(p.map((x) => [x.code, x.message]), [['lookup-unknown-article', 'points to article "toString", which does not exist']]);
  assert.strictEqual(splitFrontMatter(['---', 'constructor: a', '__proto__: b', '---']).fields.get('constructor'), 'a');
  assert.throws(() => parseArgs(['--as-of', AS_OF, '--constructor', 'x']), /Unknown option --constructor/);
  assert.throws(() => parseArgs(['--as-of', AS_OF, '--__proto__', 'x']), InputError);
  assert.throws(() => parseArgs(['--as-of', AS_OF, 'toString', 'x']), InputError);
});

test('a large knowledge base does not hit an argument or stack limit', () => {
  const files = { 'error-lookup.csv': `error,meaning,article\n${Array.from({ length: 3000 }, (_, i) => `E-${i},m,kb-k${i}`).join('\n')}\n` };
  for (let i = 0; i < 3000; i += 1) files[`kb-k${i}.md`] = article({ title: `K${i}` });
  const r = checkKb({ root: makeKb(files), asOf: AS_OF });
  assert.strictEqual(r.articles, 3000);
  assert.deepStrictEqual(r.problems, []);
});

test('bad input is an InputError: no or bad as-of, bad max-age, missing folder, missing lookup file', () => {
  const root = one(article());
  assert.throws(() => checkKb({ root }), InputError);
  assert.throws(() => checkKb({ root, asOf: '2026-02-30' }), InputError);
  for (const w of ['Today', 'tomorrow', 'now', ' today', 'today ']) assert.throws(() => checkKb({ root, asOf: w }), InputError, w);
  assert.throws(() => checkKb({ root, asOf: AS_OF, maxAge: -1 }), InputError);
  assert.throws(() => checkKb({ root, asOf: AS_OF, maxAge: 1.5 }), InputError);
  assert.throws(() => checkKb({ root: path.join(root, 'nope'), asOf: AS_OF }), /Cannot read the knowledge base folder/);
  assert.throws(() => checkKb({ root: makeKb({ 'kb-a.md': article() }), asOf: AS_OF }), /Cannot read .*error-lookup.csv/);
  assert.throws(() => checkKb({ root: path.join(root, 'kb-a.md'), asOf: AS_OF }), InputError); // a file, not a folder
});

test('parseDate accepts only real calendar dates', () => {
  assert.ok(!Number.isNaN(parseDate('2024-02-29')));
  for (const d of ['2023-02-29', '2026-13-01', '2026-00-10', '2026-12-32', '', null, undefined, 20261228]) assert.ok(Number.isNaN(parseDate(d)), String(d));
});

test('command line: exit 0 when clean and the summary line says how many were checked', () => {
  const r = run('--as-of', AS_OF, '--root', one(article()));
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stdout, `Knowledge base: 1 article checked as of ${AS_OF}, 0 problems\n`);
});

test('command line: exit 1 and one line per problem', () => {
  const r = run('--as-of', AS_OF, '--root', one(article({ owner: undefined })));
  assert.strictEqual(r.status, 1);
  assert.strictEqual(r.stdout, `kb-a.md:1: front matter has no owner\nKnowledge base: 1 article checked as of ${AS_OF}, 1 problem\n`);
});

test('command line: exit 2 for a missing as-of, a bad option, a missing value, a missing folder, a folder that is a file', () => {
  const root = one(article());
  for (const args of [['--root', root], ['--as-of', 'nope', '--root', root], ['--as-of', AS_OF, '--root', root, '--max-age', 'x'], ['--as-of', AS_OF, '--bogus', '1'], ['--as-of'], ['--as-of', AS_OF, '--root', path.join(root, 'missing')], ['--as-of', AS_OF, '--root', path.join(root, 'kb-a.md')]]) {
    const r = run(...args);
    assert.strictEqual(r.status, 2, args.join(' '));
    assert.strictEqual(r.stdout, '');
    assert.match(r.stderr, /^Knowledge base check: /);
  }
  assert.match(run('--root', root).stderr, /--as-of is required/);
});

test('command line: --max-age is read', () => {
  const root = one(article({ last_reviewed: '2026-12-20' }));
  assert.strictEqual(run('--as-of', AS_OF, '--root', root, '--max-age', '7').status, 1);
  assert.strictEqual(run('--as-of', AS_OF, '--root', root, '--max-age', '8').status, 0);
});

test('the same files give the same answer on every run', () => {
  const root = path.join(__dirname, 'fixtures', 'kb-bad');
  assert.strictEqual(run('--as-of', AS_OF, '--root', root).stdout, run('--as-of', AS_OF, '--root', root).stdout);
});

// The seeded examples: 9 problems on purpose, one of each kind, and an answer list the check has to match exactly.
test('the seeded bad examples: the check finds exactly the answer list, nothing more', () => {
  const dir = path.join(__dirname, 'fixtures', 'kb-bad');
  const answers = JSON.parse(fs.readFileSync(path.join(dir, 'answers.json'), 'utf8'));
  assert.strictEqual(answers.problems.length, 9);
  const found = checkKb({ root: dir, asOf: answers.asOf }).problems.map((p) => ({ file: p.file, code: p.code }));
  const key = (x) => `${x.file} ${x.code}`;
  assert.deepStrictEqual(found.map(key).sort(), answers.problems.map(key).sort());
  assert.strictEqual(new Set(answers.problems.map((a) => a.code)).size, 9); // nine different kinds
  assert.strictEqual(run('--as-of', answers.asOf, '--root', dir).status, 1);
});

test('the seeded bad examples are not inside the live playbook folder', () => {
  const live = path.join(__dirname, '..', 'playbook');
  assert.ok(!path.join(__dirname, 'fixtures', 'kb-bad').startsWith(live));
});

// The real articles.
const REAL = path.join(__dirname, '..', 'playbook', 'knowledge-base');
test('the real articles are clean', () => {
  const r = checkKb({ root: REAL, asOf: AS_OF });
  assert.deepStrictEqual(r.problems, []);
  assert.strictEqual(r.articles, 8);
});

test('the real articles: the template has every section and field, and every article has an image or a link to another article', () => {
  const t = fs.readFileSync(path.join(REAL, 'article-template.md'), 'utf8').replace(/\r\n/g, '\n');
  for (const s of REQUIRED_SECTIONS) assert.ok(t.includes(`\n## ${s}\n`), s);
  for (const f of ['title', 'product_area', 'last_reviewed', 'owner']) assert.match(t, new RegExp(`^${f}:`, 'm'));
  const articles = fs.readdirSync(REAL).filter((n) => /^kb-\d+.*\.md$/.test(n));
  assert.strictEqual(articles.length, 8);
  for (const n of articles) assert.match(fs.readFileSync(path.join(REAL, n), 'utf8'), /\]\(kb-\d+[^)]*\.md\)/, n);
  assert.strictEqual(articles.filter((n) => /!\[[^\]]+\]\(/.test(fs.readFileSync(path.join(REAL, n), 'utf8'))).length, 3);
});

test('the real articles go stale: the same files fail when checked 100 days later', () => {
  const r = checkKb({ root: REAL, asOf: '2027-04-07' });
  assert.ok(r.problems.length > 0 && r.problems.every((p) => p.code === 'stale'));
});

test('--as-of today reads the clock (and only then): padded date, same boundary as a typed date', () => {
  assert.strictEqual(resolveAsOf('today', () => new Date(2027, 0, 5)), '2027-01-05');
  assert.strictEqual(resolveAsOf('today', () => new Date(2026, 11, 28)), '2026-12-28');
  assert.strictEqual(resolveAsOf('2026-12-28', () => { throw new Error('the clock must not be read'); }), '2026-12-28');
  const now = () => new Date(2026, 11, 28);
  const fresh = checkKb({ root: one(article({ last_reviewed: '2026-09-29' })), asOf: 'today', now });
  assert.deepStrictEqual([fresh.problems, fresh.asOf], [[], '2026-12-28']);
  assert.deepStrictEqual(checkKb({ root: one(article({ last_reviewed: '2026-09-28' })), asOf: 'today', now }).problems.map((p) => p.code), ['stale']);
});

test('command line: --as-of today works against the real clock, and any other word exits 2', () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const today = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const r = run('--as-of', 'today', '--root', one(article({ last_reviewed: today })));
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, new RegExp(`as of ${today}, 0 problems`));
  for (const w of ['tomorrow', 'Today', 'now']) {
    const bad = run('--as-of', w, '--root', one(article()));
    assert.strictEqual(bad.status, 2, w);
    assert.match(bad.stderr, /--as-of must be today or a real date/);
  }
});

test('a last reviewed date after the as-of date is a problem; the same day is fine', () => {
  assert.deepStrictEqual(codes(one(article({ last_reviewed: AS_OF }))), []);
  const p = checkKb({ root: one(article({ last_reviewed: '2026-12-29' })), asOf: AS_OF }).problems;
  assert.deepStrictEqual(p.map((x) => [x.code, x.message]), [['future-date', 'last_reviewed 2026-12-29 is after 2026-12-28']]);
  assert.deepStrictEqual(codes(one(article({ last_reviewed: '2099-01-01' }))), ['future-date']);
});

test('only files named kb-*.md are articles: a README.md or notes.md in the folder is left alone', () => {
  const root = one(article(), { 'README.md': 'no front matter, no sections', 'notes.md': '# notes', 'kb.md': 'x', 'article-template.md': 'x' });
  const r = checkKb({ root, asOf: AS_OF });
  assert.deepStrictEqual(r.problems, []);
  assert.strictEqual(r.articles, 1);
  assert.strictEqual(checkKb({ root: one(article(), { 'kb-extra.md': article() }), asOf: AS_OF }).problems[0].code, 'not-in-lookup');
});
