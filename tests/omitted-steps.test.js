const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { check, words, keyWords, splitPages, linesOf, parseClaims, targetKey, LIMITS, report, readPlaybook } = require('../scripts/omitted-steps.js');
const CASES = require('./fixtures/omitted-steps-cases.json');

const CLAIM = 'When: the key turns on\nNeeds: the domain must state the key';
const page = (name, text) => ({ name, text });
const rowOf = (r, claim, name) => r.claims[claim].pages.find((p) => p.page === name);

test('the three saved cases give the same counts and Markdown as the Workbench', () => {
  assert.strictEqual(CASES.length, 3);
  const want = [
    { pages: 3, claims: 1, making: 3, gaps: 3, gapPages: 2, unmade: 0 },
    { pages: 2, claims: 1, making: 2, gaps: 0, gapPages: 0, unmade: 0 },
    { pages: 2, claims: 1, making: 0, gaps: 0, gapPages: 0, unmade: 1 },
  ];
  CASES.forEach((c, i) => {
    const r = check(c.pages, c.claims);
    assert.strictEqual(r.state, 'ready', c.label);
    assert.deepStrictEqual(r.counts, want[i], c.label);
    assert.deepStrictEqual(r.counts, c.expected.counts, c.label);
    assert.strictEqual(r.markdown, c.expected.markdown, c.label);
  });
});

test('the markdown of the first saved case is exact', () => {
  const md = [
    '# Omitted Steps', '',
    '3 pages · 1 claim · 3 steps left out on 2 pages', '',
    '## When a report can be scheduled',
    'Needs: choose a recipient list; set the time zone', '',
    '### Release notes', '- Missing: choose a recipient list', '- Missing: set the time zone', '',
    '### Quick start', '- Covered: choose a recipient list', '- Missing: set the time zone', '',
    '### Reports guide', '- Covered: choose a recipient list', '- Covered: set the time zone',
  ].join('\n');
  assert.strictEqual(check(CASES[0].pages, CASES[0].claims).markdown, md);
});

test('the second saved case covers one step by a link', () => {
  const r = check(CASES[1].pages, CASES[1].claims);
  assert.deepStrictEqual(rowOf(r, 0, 'Quick start').steps[1], { step: 'set the time zone', state: 'link', via: 'Reports guide' });
  assert.match(r.markdown, /- Covered by a link to Reports guide: set the time zone/);
});

test('the third saved case says no page makes the claim', () => {
  const r = check(CASES[2].pages, CASES[2].claims);
  assert.match(r.markdown, /No page makes this claim\./);
});

test('words lower-cases, drops Markdown marks and splits on punctuation', () => {
  assert.deepStrictEqual(words('  **The Key**, turns-on!  '), ['the', 'key', 'turns', 'on']);
  assert.deepStrictEqual(words(null), []);
  assert.deepStrictEqual(words('Café 2024'), ['café', '2024']);
});

test('keyWords drops the stop words', () => {
  assert.deepStrictEqual(keyWords('The domain must state the key'), ['domain', 'state', 'key']);
  assert.deepStrictEqual(keyWords('you can and should'), []);
});

test('a word matches its longer form when the shorter has 4 or more letters', () => {
  const r = check([page('P', 'The domain states the key.\nThe key turns on.')], CLAIM);
  assert.strictEqual(r.counts.gaps, 0);
  const r2 = check([page('P', 'Lists are shown here.\nThe key turns on.')], 'When: key turns on\nNeeds: list shown');
  assert.strictEqual(r2.counts.gaps, 0);
  const r3 = check([page('P', 'The listing is shown here.\nThe key turns on.')], 'When: key turns on\nNeeds: list shown');
  assert.strictEqual(r3.counts.gaps, 0);
});

test('a state word matches states but a 3-letter word must be equal', () => {
  const ok = check([page('P', 'The key turns on.\nIt states a value.')], 'When: key turns on\nNeeds: state value');
  assert.strictEqual(ok.counts.gaps, 0);
  const no = check([page('P', 'The key turns on.\nSee the ten items.')], 'When: key turns on\nNeeds: tenant items');
  assert.strictEqual(no.counts.gaps, 1);
});

test('three-letter words are not matched by a longer word', () => {
  const r = check([page('P', 'The key turns on.\nUse the setup tool.')], 'When: key turns on\nNeeds: set tool');
  assert.strictEqual(r.counts.gaps, 1);
});

test('parseClaims reads When and Needs lines with their line numbers', () => {
  const p = parseClaims('When: a\nNeeds: b\nNeed: c\n\nwhen : d\nNEEDS:e');
  assert.deepStrictEqual(p.claims.map((c) => [c.when, c.steps, c.line]), [['a', ['b', 'c'], 1], ['d', ['e'], 5]]);
  assert.deepStrictEqual(p.issues, []);
});

test('a Needs line before any When line is ignored and said so', () => {
  const p = parseClaims('Needs: b\nWhen: a\nNeeds: c');
  assert.deepStrictEqual(p.issues, ['Line 1 is a Needs line before any When line, so it was ignored.']);
  assert.deepStrictEqual(p.claims[0].steps, ['c']);
});

test('a line that is not When or Needs is ignored with its line number', () => {
  const p = parseClaims('When: a\nA comment\nNeeds: b');
  assert.deepStrictEqual(p.issues, ['Line 2 is not a When or Needs line, so it was ignored.']);
  assert.deepStrictEqual(p.claims[0].steps, ['b']);
});

test('only the first 20 claims are read', () => {
  const text = Array.from({ length: 22 }, (_, i) => `When: claim ${i}\nNeeds: step`).join('\n');
  const p = parseClaims(text);
  assert.strictEqual(p.claims.length, LIMITS.claims);
  assert.deepStrictEqual(p.issues, ['Only the first 20 claims were read.']);
});

test('only the first 10 steps of a claim are read', () => {
  const text = ['When: a', ...Array.from({ length: 12 }, (_, i) => `Needs: step ${i}`)].join('\n');
  const p = parseClaims(text);
  assert.strictEqual(p.claims[0].steps.length, LIMITS.steps);
  assert.deepStrictEqual(p.issues, ['Line 12: only the first 10 steps of a claim are read.', 'Line 13: only the first 10 steps of a claim are read.']);
});

test('a phrase is cut at 200 characters', () => {
  const p = parseClaims(`When: ${'x'.repeat(300)}`);
  assert.strictEqual(p.claims[0].when.length, LIMITS.phraseChars);
});

test('an empty phrase is ignored and said so', () => {
  const r = check([page('P', 'The key turns on.')], 'When:\nNeeds: x\nWhen: alpha\nNeeds:\nWhen: beta\nNeeds: c');
  assert.ok(r.issues.includes('A When line has no usable words, so its claim was ignored.'));
  assert.ok(r.issues.includes('A Needs line under "alpha" has no usable words, so it was ignored.'));
  assert.ok(r.issues.includes('"alpha" has no Needs line, so there is nothing to check.'));
});

test('a phrase of only stop words is empty too', () => {
  const r = check([page('P', 'text here')], 'When: the\nNeeds: x');
  assert.strictEqual(r.state, 'no-claims');
});

test('linesOf skips front matter, fences and table rules, and takes list marks off', () => {
  const text = '---\nowner: someone\n---\n# Heading Words\n```\n| --- | --- |\n- [x] Done item\n1. First step\n* Bullet\n> Quote';
  assert.deepStrictEqual(linesOf(text).map((l) => l.text), ['Heading Words', 'Done item', 'First step', 'Bullet', 'Quote']);
});

test('linesOf keeps headings and reads a table row as one line', () => {
  const lines = linesOf('## Setup guide\n| Role | Owns |\n| --- | --- |\n| Admin | Members |');
  assert.deepStrictEqual(lines.map((l) => l.text), ['Setup guide', 'Role Owns', 'Admin Members']);
});

test('a link keeps its text and records its target', () => {
  const [l] = linesOf('See the [reports guide](../a/reports-guide.md#top) and ![pic](x.png).');
  assert.strictEqual(l.text, 'See the reports guide and pic.');
  assert.deepStrictEqual(l.links, ['../a/reports-guide.md#top', 'x.png']);
});

test('targetKey takes the last part of the path with no hash, query or extension', () => {
  assert.strictEqual(targetKey('reports-guide.md'), 'reports-guide');
  assert.strictEqual(targetKey('./reports-guide.md#top'), 'reports-guide');
  assert.strictEqual(targetKey('../x/Reports%20Guide.html?a=1'), 'reports-20guide');
  assert.strictEqual(targetKey('https://example.com/docs/'), 'docs');
});

test('splitPages starts a page at each === name === line', () => {
  const pages = splitPages('first\n=== B ===\nsecond\r\n=== C ===\nthird');
  assert.deepStrictEqual(pages, [{ name: '', text: 'first' }, { name: 'B', text: 'second' }, { name: 'C', text: 'third' }]);
  assert.deepStrictEqual(splitPages(7), [{ name: '', text: '' }]);
});

const OWNER = page('Owner', 'The key turns on at noon.');
const HAS_STEP = 'Setup says the domain states the key.';

test('a step on the page itself is covered here', () => {
  const r = check([page('Owner', `The key turns on at noon.\n${HAS_STEP}`)], CLAIM);
  assert.strictEqual(rowOf(r, 0, 'Owner').steps[0].state, 'here');
});

test('a link resolves by page name slug', () => {
  const r = check([page('Owner', 'The key turns on. See [more](setup-guide).'), page('Setup guide', HAS_STEP)], CLAIM);
  assert.deepStrictEqual(rowOf(r, 0, 'Owner').steps[0], { step: 'the domain must state the key', state: 'link', via: 'Setup guide' });
});

test('a link resolves by file name, with ./ and a hash', () => {
  const plain = check([page('Owner', 'The key turns on. [x](reports-guide.md)'), page('Reports guide', HAS_STEP)], CLAIM);
  assert.strictEqual(rowOf(plain, 0, 'Owner').steps[0].state, 'link');
  const dotted = check([page('Owner', 'The key turns on. [x](./reports-guide.md#top)'), page('Reports guide', HAS_STEP)], CLAIM);
  assert.strictEqual(rowOf(dotted, 0, 'Owner').steps[0].state, 'link');
});

test('a step nowhere on the page or its links is missing', () => {
  const r = check([OWNER, page('Other', 'Nothing useful.')], CLAIM);
  assert.strictEqual(rowOf(r, 0, 'Owner').steps[0].state, 'missing');
  assert.deepStrictEqual(r.counts, { pages: 2, claims: 1, making: 1, gaps: 1, gapPages: 1, unmade: 0 });
});

test('a link to a page that does not cover the step is not coverage', () => {
  const r = check([page('Owner', 'The key turns on. [x](other.md)'), page('Other', 'Nothing useful.')], CLAIM);
  assert.strictEqual(rowOf(r, 0, 'Owner').steps[0].state, 'missing');
});

test('a link to a page that is not in the set is not coverage', () => {
  const r = check([page('Owner', 'The key turns on. [x](gone.md)')], CLAIM);
  assert.strictEqual(rowOf(r, 0, 'Owner').steps[0].state, 'missing');
});

test('links go one hop only', () => {
  const r = check([page('Owner', 'The key turns on. [x](middle.md)'), page('Middle', 'Go on. [y](far.md)'), page('Far', HAS_STEP)], CLAIM);
  assert.strictEqual(rowOf(r, 0, 'Owner').steps[0].state, 'missing');
});

test('a page linking to itself does not cover', () => {
  const r = check([page('Owner', 'The key turns on. [me](owner.md)')], CLAIM);
  assert.strictEqual(rowOf(r, 0, 'Owner').steps[0].state, 'missing');
});

test('a page makes the claim only when all When words are on one line', () => {
  const same = check([page('P', 'The key turns on.')], 'When: key turns on\nNeeds: x');
  assert.strictEqual(same.counts.making, 1);
  const split = check([page('P', 'The key.\nIt turns on.')], 'When: key turns on\nNeeds: x');
  assert.strictEqual(split.counts.making, 0);
  assert.strictEqual(split.counts.unmade, 1);
});

test('a step needs all its words on one line too', () => {
  const r = check([page('P', 'The key turns on.\nThe domain.\nStates it.')], CLAIM);
  assert.strictEqual(r.counts.gaps, 1);
});

test('pages with the same name stay apart', () => {
  const r = check([page('Guide', 'The key turns on.'), page('guide', `The key turns on.\n${HAS_STEP}`)], CLAIM);
  assert.deepStrictEqual(r.claims[0].pages.map((p) => [p.page, p.missing]), [['Guide', 1], ['guide (2)', 0]]);
});

test('pages with no name are called Page N and empty pages are skipped', () => {
  const r = check([page('', '  '), page('', 'The key turns on.')], CLAIM);
  assert.strictEqual(r.counts.pages, 1);
  assert.strictEqual(r.claims[0].pages[0].page, 'Page 1');
});

test('only the first 30 pages are read', () => {
  const pages = Array.from({ length: 32 }, (_, i) => page(`P${i}`, 'text'));
  const r = check(pages, CLAIM);
  assert.strictEqual(r.state, 'ready');
  assert.ok(r.issues.includes('Only the first 30 pages were read.'));
  const r2 = check(pages, 'When: text\nNeeds: x');
  assert.strictEqual(r2.counts.pages, 30);
});

test('only the first 60,000 characters of a page are read', () => {
  const long = `The key turns on.\n${'filler '.repeat(9000)}\n${HAS_STEP}`;
  const r = check([page('Long', long)], CLAIM);
  assert.ok(r.issues.includes('Only the first 60,000 characters of Long were read.'));
  assert.strictEqual(rowOf(r, 0, 'Long').steps[0].state, 'missing');
});

test('odd input never throws', () => {
  for (const pages of [null, undefined, 5, 'text', {}, [null, 3, [], 'x', { name: 4, text: 7 }]]) {
    for (const claims of [null, undefined, 5, [], {}, CLAIM]) {
      assert.doesNotThrow(() => check(pages, claims));
    }
  }
  assert.doesNotThrow(() => linesOf(null));
  assert.doesNotThrow(() => parseClaims([1, 2]));
  assert.doesNotThrow(() => splitPages([]));
});

test('no pages and no claims are named states', () => {
  assert.strictEqual(check([], CLAIM).state, 'no-pages');
  assert.strictEqual(check(null, CLAIM).state, 'no-pages');
  assert.strictEqual(check([OWNER], '').state, 'no-claims');
  assert.strictEqual(check([OWNER], 'not a claim').state, 'no-claims');
  assert.deepStrictEqual(check([OWNER], 'not a claim').issues, ['Line 1 is not a When or Needs line, so it was ignored.']);
});

test('markdown prints issues as quotes and uses singular words', () => {
  const r = check([OWNER], `Note\n${CLAIM}`);
  assert.ok(r.markdown.startsWith('# Omitted Steps\n\n1 pages · 1 claim · 1 step left out on 1 page\n\n> Line 1 is not'));
});

test('the report is the Markdown, or one line when nothing can be checked', () => {
  const r = check([OWNER], CLAIM);
  assert.strictEqual(report(r), r.markdown);
  assert.strictEqual(report(check([], CLAIM)), 'Omitted steps: nothing to check (no guide pages were found).');
  assert.strictEqual(report(check([OWNER], '')), 'Omitted steps: nothing to check (no claims were found).');
});

test('the command line prints the report and exits 0, and --strict exits 1 on a gap, on nothing to check, and 0 when complete', () => {
  const { spawnSync } = require('child_process');
  const os = require('os');
  const script = path.join(__dirname, '..', 'scripts', 'omitted-steps.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omitted-'));
  const claims = path.join(dir, 'claims.txt');
  const gap = path.join(dir, 'gap');
  const full = path.join(dir, 'full');
  fs.mkdirSync(gap); fs.mkdirSync(full);
  fs.writeFileSync(path.join(gap, 'owner.md'), 'The key turns on.\n');
  fs.writeFileSync(path.join(full, 'owner.md'), 'The key turns on.\nThe domain states the key.\n');
  fs.writeFileSync(claims, CLAIM + '\n');
  const run = (root, file, strict) => spawnSync(process.execPath, [script, '--root', root, '--claims', file, ...(strict ? ['--strict'] : [])], { encoding: 'utf8' });
  const plain = run(gap, claims, false);
  assert.strictEqual(plain.status, 0);
  assert.match(plain.stdout, /^# Omitted Steps/);
  const strict = run(gap, claims, true);
  assert.strictEqual(strict.status, 1);
  assert.strictEqual(strict.stdout, plain.stdout);
  assert.strictEqual(run(full, claims, true).status, 0);
  fs.writeFileSync(claims, 'When the key turns on\n');
  const empty = run(full, claims, true);
  assert.strictEqual(empty.status, 1);
  assert.match(empty.stdout, /nothing to check/);
  assert.strictEqual(run(full, claims, false).status, 0);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('the real claims file reads cleanly and the guides are found by file name', () => {
  const root = path.join(__dirname, '..', 'playbook');
  const pages = readPlaybook(root);
  assert.ok(pages.length >= 8);
  assert.ok(pages.every((p) => !p.name.includes('/') && !p.name.endsWith('.md')));
  assert.ok(!pages.some((p) => p.name === 'CHANGELOG'));
  const r = check(pages, fs.readFileSync(path.join(__dirname, '..', 'scripts', 'omitted-steps.claims.txt'), 'utf8'));
  assert.strictEqual(r.state, 'ready');
  assert.deepStrictEqual(r.issues, []);
  assert.strictEqual(r.counts.claims, 5); // the number of gaps changes as the guides are fixed, so it is not pinned here
});

test('only ordinary endings count: user is not username, time is not timeout, sign is not signature', () => {
  const r = check([page('A', 'Create a username and password.\nCheck the timeout.\nAdd a signature.\nStart listing items.')], 'When: create\nNeeds: enable user\nNeeds: check time\nNeeds: add sign\nNeeds: start list');
  assert.deepStrictEqual(r.claims[0].pages[0].steps.map((s) => s.state), ['missing', 'missing', 'missing', 'here']);
});

test('page names that collide are kept apart: Guide, Guide and Guide (2) become three pages', () => {
  const r = check([page('Guide', 'The key turns on.'), page('Guide', 'The key turns on.'), page('Guide (2)', 'The key turns on.')], CLAIM);
  assert.deepStrictEqual(r.claims[0].pages.map((p) => p.page).sort(), ['Guide', 'Guide (2)', 'Guide (2) (2)']);
});

test('a folder README.md is not read as a guide', () => {
  const os = require('os');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'omitted-'));
  fs.writeFileSync(path.join(root, 'guide.md'), '# Guide\n\nPass it to the team.\n');
  fs.writeFileSync(path.join(root, 'README.md'), '# Folder\n\nPass it to the team.\n');
  assert.deepStrictEqual(readPlaybook(root).map((p) => p.name), ['guide']);
});
