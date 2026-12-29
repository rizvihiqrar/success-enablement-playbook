const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { find, sentencesOf, words, LIMITS, CONDITION_WORDS, readPlaybook } = require('../scripts/repeated-claims.js');
const CASES = require('./fixtures/claims-cases.json');

const pair = (a, b) => [{ name: 'A', text: a }, { name: 'B', text: b }];

test('the three saved cases give the expected counts and first claim', () => {
  assert.strictEqual(CASES.length, 3);
  for (const c of CASES) {
    const r = find(c.pages);
    assert.strictEqual(r.state, 'ready', c.label);
    assert.deepStrictEqual(r.counts, c.expected.counts, c.label);
    assert.strictEqual(r.claims.length ? r.claims[0].text : null, c.expected.firstClaim, c.label);
  }
});

test('front matter, headings, fenced code and table rules are skipped; a table row is read cell by cell', () => {
  const text = [
    '---', 'owner: someone', 'title: Front matter has four words', '---',
    '# A heading with plenty of words',
    '```', 'code inside a fence has many words', '```',
    '| a | b |', '| --- | --- |', '| A table cell with enough words | short |',
    '[Open guide](https://example.com/x)',
    'This sentence is kept as it is.',
  ].join('\n');
  assert.deepStrictEqual(sentencesOf(text), ['A table cell with enough words', 'This sentence is kept as it is.']);
});

test('list marks and checkbox marks come off', () => {
  const s = sentencesOf('- First item has enough words.\n1. Second item has enough words.\n- [x] Third item has enough words.\n* [ ] Fourth item has enough words.');
  assert.deepStrictEqual(s, ['First item has enough words.', 'Second item has enough words.', 'Third item has enough words.', 'Fourth item has enough words.']);
});

test('a sentence under 4 words is ignored', () => {
  assert.deepStrictEqual(sentencesOf('Too short here.\nThis one has four.'), ['This one has four.']);
  assert.strictEqual(LIMITS.minWords, 4);
});

test('the same sentence twice on one page counts as one page', () => {
  const r = find(pair('Exports are limited to ten thousand rows.\nExports are limited to ten thousand rows.', 'Exports are limited to ten thousand rows.'));
  assert.strictEqual(r.counts.sentences, 2);
  assert.strictEqual(r.claims.length, 1);
  assert.deepStrictEqual(r.claims[0].pages, ['A', 'B']);
  const one = find(pair('Exports are limited to ten thousand rows.\nExports are limited to ten thousand rows.', 'Something else entirely is written here.'));
  assert.strictEqual(one.claims.length, 0);
});

test('capitals, punctuation and extra spaces are ignored when matching', () => {
  const r = find(pair('Reset   links stop working!', '- **reset links** stop, working.'));
  assert.strictEqual(r.counts.repeated, 1);
  assert.strictEqual(r.counts.drifted, 0);
  assert.deepStrictEqual(words('  Reset-Links  STOP working. '), ['reset', 'links', 'stop', 'working']);
});

test('a longer copy with a condition word is drifted and added names the extra words in order', () => {
  const r = find(pair('Reset links stop working.', 'Reset links stop working after 24 hours.'));
  assert.strictEqual(r.counts.drifted, 1);
  const c = r.claims[0];
  assert.strictEqual(c.drifted, true);
  assert.strictEqual(c.text, 'Reset links stop working.');
  assert.deepStrictEqual(c.pages, ['A']);
  assert.strictEqual(c.variants.length, 1);
  assert.strictEqual(c.variants[0].page, 'B');
  assert.strictEqual(c.variants[0].added, 'after 24 hours');
});

test('extra words with no condition word are not drift', () => {
  const r = find(pair('Reset links stop working.', 'Reset links quickly stop working today.'));
  assert.strictEqual(r.counts.drifted, 0);
  assert.strictEqual(r.claims.length, 0);
  assert.ok(CONDITION_WORDS.includes('after'));
});

test('more than 8 added words is not drift', () => {
  const nine = find(pair('Reset links stop working.', 'Reset links stop working unless one two three four five six seven eight.'));
  assert.strictEqual(nine.counts.drifted, 0);
  const eight = find(pair('Reset links stop working.', 'Reset links stop working unless one two three four five six seven.'));
  assert.strictEqual(eight.counts.drifted, 1);
});

test('two pages with the same name are kept apart', () => {
  const r = find([
    { name: 'Guide', text: 'Reset links stop working.' },
    { name: 'guide', text: 'Reset links stop working.' },
  ]);
  assert.deepStrictEqual(r.pageNames, ['Guide', 'guide (2)']);
  assert.deepStrictEqual(r.claims[0].pages, ['Guide', 'guide (2)']);
});

test('fewer than 2 pages gives one-page or empty', () => {
  assert.strictEqual(find([{ name: 'A', text: 'Only one page is given here.' }]).state, 'one-page');
  assert.strictEqual(find([]).state, 'empty');
  assert.strictEqual(find([{ name: 'A', text: '   ' }, { name: 'B', text: 'Only one page has text.' }]).state, 'one-page');
});

test('null, number and object input never throws', () => {
  for (const bad of [null, undefined, 42, {}, 'text', [null, 7, 'x', { name: 5, text: 9 }]]) {
    assert.doesNotThrow(() => find(bad));
    assert.ok(['empty', 'one-page', 'ready'].includes(find(bad).state));
  }
  assert.deepStrictEqual(sentencesOf(null), []);
  assert.deepStrictEqual(sentencesOf(12), []);
  assert.deepStrictEqual(words(undefined), []);
});

test('results are identical when the same pages are given twice', () => {
  for (const c of CASES) {
    assert.deepStrictEqual(find(c.pages), find(JSON.parse(JSON.stringify(c.pages))));
  }
});

test('sentences of the same length are never drift of each other', () => {
  const r = find(pair('Reset links stop working after hours.', 'Reset links stop working after hours.'));
  assert.strictEqual(r.counts.drifted, 0);
  assert.strictEqual(r.counts.repeated, 1);
  const same = find(pair('Links reset after one day.', 'Links reset only one day.'));
  assert.strictEqual(same.counts.drifted, 0);
});

test('code inside a fence is not compared', () => {
  const r = find(pair('```\nReset links stop working.\n```', '```\nReset links stop working.\n```'));
  assert.strictEqual(r.counts.sentences, 0);
  assert.strictEqual(r.claims.length, 0);
});

test('the real playbook folder runs without throwing', () => {
  const pages = readPlaybook(path.resolve(__dirname, '..', 'playbook'));
  assert.ok(pages.length > 3);
  assert.ok(pages.every((p) => !p.name.includes('\\')));
  const r = find(pages);
  assert.strictEqual(r.state, 'ready');
  assert.ok(Number.isInteger(r.counts.drifted));
});

test('a full stop after an abbreviation does not end a sentence', () => {
  assert.deepStrictEqual(sentencesOf('Visit e.g. Google for the best results today. Dr. Smith agrees with the plan now.'), ['Visit e.g. Google for the best results today.', 'Dr. Smith agrees with the plan now.']);
});

test('ordinary words that look like abbreviations (ms, no, vs, etc) still end a sentence', () => {
  assert.deepStrictEqual(sentencesOf('One request takes 500 ms. Do not guess a cause here.'), ['One request takes 500 ms.', 'Do not guess a cause here.']);
});

test('the changelog is not compared with the guides', () => {
  const { readPlaybook } = require('../scripts/repeated-claims.js');
  const names = readPlaybook(require('path').join(__dirname, '..', 'playbook')).map((p) => p.name);
  assert.ok(names.length > 5);
  assert.ok(!names.includes('CHANGELOG.md'));
});

test('a folder README.md is not read as a guide', () => {
  const os = require('os');
  const fs = require('fs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'claims-'));
  fs.writeFileSync(path.join(root, 'guide.md'), '# Guide\n\nReset links stop working after 24 hours.\n');
  fs.writeFileSync(path.join(root, 'README.md'), '# Folder\n\nReset links stop working after 24 hours.\n');
  assert.deepStrictEqual(readPlaybook(root).map((p) => p.name), ['guide.md']);
});
