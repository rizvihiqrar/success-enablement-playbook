const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { checkPlaybook } = require('../scripts/check-playbook.js');

const root = path.join(__dirname, '..', 'playbook');
const dir = path.join(root, 'onboarding', 'safe-import');
const read = (...p) => fs.readFileSync(path.join(dir, ...p), 'utf8').replace(/\r\n/g, '\n');

// Reads a comma-delimited file the way the import-checks tool does: header is line 1, and a line is never skipped.
function parseCsv(text) {
  const lines = text.split('\n');
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.map((l) => l.split(','));
}
const loadFile = (...p) => parseCsv(read(...p));

const COLUMNS = ['receipt id', 'item', 'received', 'quantity', 'shelf'];
const SHELVES = parseCsv(read('shelves.csv')).slice(1).map((r) => r[0]);

function realDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

// Rules from stock-receipts.spec.yaml. Returns a list of { row, problem }; row is the line number, header = 1.
function check(rows) {
  const out = [];
  if (rows[0].join(',') !== COLUMNS.join(',')) return [{ row: 1, problem: 'header' }];
  const seen = new Map();
  rows.slice(1).forEach((r, i) => {
    const row = i + 2;
    if (r.length !== COLUMNS.length) return out.push({ row, problem: 'columns' });
    const [id, item, received, quantity, shelf] = r;
    if (!id.trim()) out.push({ row, problem: 'empty' });
    else if (id.length > 8) out.push({ row, problem: 'length' });
    else if (seen.has(id)) out.push({ row, problem: 'repeat' });
    else seen.set(id, row);
    if (!item.trim()) out.push({ row, problem: 'empty' });
    if (!received.trim()) out.push({ row, problem: 'empty' });
    else if (!realDate(received)) out.push({ row, problem: 'date' });
    if (!quantity.trim()) out.push({ row, problem: 'empty' });
    else if (!/^-?\d+$/.test(quantity) || +quantity < 1) out.push({ row, problem: 'quantity' });
    if (!shelf.trim()) out.push({ row, problem: 'empty' });
    else if (!SHELVES.includes(shelf)) out.push({ row, problem: 'shelf' });
  });
  return out;
}

// The answer key: one table per file, each row `| file | row | what is wrong | fix |`.
function answerKey() {
  const text = read('answer-key.md');
  return [...text.matchAll(/^\| (receipts-week-\d\.csv) \| (\d+) \| (.+?) \| (.+?) \|$/gm)].map((m) => ({ file: m[1], row: +m[2], wrong: m[3], fix: m[4] }));
}

const FILES = ['receipts-week-1.csv', 'receipts-week-2.csv', 'receipts-week-3.csv'];

test('there are three practice files and three clean copies', () => {
  assert.deepStrictEqual(fs.readdirSync(path.join(dir, 'practice-files')).sort(), FILES);
  assert.deepStrictEqual(fs.readdirSync(path.join(dir, 'clean')).sort(), FILES.map((f) => f.replace('.csv', '.clean.csv')));
});

test('the answer key lists the 7 seeded mistakes, at least one for every practice file, each with a fix', () => {
  const key = answerKey();
  assert.strictEqual(key.length, 7);
  for (const f of FILES) assert.ok(key.some((k) => k.file === f), `${f} has no line in the answer key`);
  for (const k of key) assert.ok(k.fix.length > 10 && k.wrong.length > 10, `weak answer: ${k.file} row ${k.row}`);
});

test('every mistake in the answer key is really in the file at that row', () => {
  const expected = {
    1: { 4: (r) => r[0] === 'R-1002' && loadFile('practice-files', 'receipts-week-1.csv')[2][0] === 'R-1002', 6: (r) => r[3] === '-6' },
    2: { 3: (r) => r[2] === '03/09/2026', 5: (r) => r.length === 6 && r[5] === '' },
    3: { 1: (r) => !r.includes('shelf') && r.length === 4, 5: (r) => r.every((v) => v === '') && r.length === 5, 6: (r) => r.every((v) => v === '') && r.length === 5 },
  };
  const key = answerKey();
  for (const [n, rows] of Object.entries(expected)) {
    const file = `receipts-week-${n}.csv`;
    const data = loadFile('practice-files', file);
    const listed = key.filter((k) => k.file === file).map((k) => k.row).sort((a, b) => a - b);
    assert.deepStrictEqual(listed, Object.keys(rows).map(Number), `${file}: answer key rows`);
    for (const [row, test_] of Object.entries(rows)) assert.ok(test_(data[row - 1]), `${file} row ${row} does not hold the seeded mistake`);
  }
});

test('the rules find exactly the seeded mistakes in each practice file, and nothing else', () => {
  const key = answerKey();
  for (const f of FILES) {
    const found = check(loadFile('practice-files', f));
    assert.ok(found.length >= 1, `${f} has no mistake`);
    const rowsFound = [...new Set(found.map((p) => p.row))];
    const rowsKey = key.filter((k) => k.file === f).map((k) => k.row);
    if (f === 'receipts-week-3.csv') {
      // the header is refused first; once it is fixed the empty lines show up
      assert.deepStrictEqual(found, [{ row: 1, problem: 'header' }]);
      const fixed = loadFile('practice-files', f).map((r, i) => (i === 0 ? [...r, 'shelf'] : r.length === 4 ? [...r, 'A1'] : r));
      assert.deepStrictEqual([...new Set(check(fixed).map((p) => p.row))], [5, 6]);
    } else {
      assert.deepStrictEqual(rowsFound, rowsKey, `${f}: rules and answer key disagree`);
    }
  }
});

test('the clean copy of each file passes the rules, has the same number of lines, and uses the same receipt ids', () => {
  for (const f of FILES) {
    const clean = loadFile('clean', f.replace('.csv', '.clean.csv'));
    assert.deepStrictEqual(check(clean), [], `${f}: the clean copy has a problem`);
    assert.strictEqual(clean.length, 7);
    const practice = loadFile('practice-files', f);
    const ids = clean.map((r) => r[0]);
    const known = practice.slice(1).map((r) => r[0]).filter((id) => id !== '');
    for (const id of known) assert.ok(ids.includes(id) || id === 'R-1002', `${f}: ${id} is not in the clean copy`);
  }
});

test('the spec file names the same columns as the column list page and the rules here', () => {
  const spec = read('stock-receipts.spec.yaml');
  const names = [...spec.matchAll(/^ {2}- name: (.+)$/gm)].map((m) => m[1]);
  assert.deepStrictEqual(names, COLUMNS);
  const list = read('column-list.md');
  for (const c of COLUMNS) assert.ok(list.includes(`| ${c} |`), `${c} is not on the column list page`);
  assert.match(spec, /lookup: \{ file: shelves\.csv, column: code \}/);
  assert.deepStrictEqual(SHELVES, ['A1', 'A2', 'B1', 'C1']);
});

test('the guide names the steps in order', () => {
  const heads = [...read('first-safe-import.md').matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  assert.deepStrictEqual(heads, [
    'What You Need',
    '1. Back Up',
    '2. Check The File Against The Column List',
    '3. Dry Run On A Few Rows',
    '4. Count Before',
    '5. Real Run',
    '6. Count After',
    '7. When It Goes Wrong',
    'Practice Run',
  ]);
});

test('the guide gives the exact check command and says the tool writes nothing', () => {
  const text = read('first-safe-import.md');
  assert.ok(text.includes('node src/cli.ts <path to the file> --spec <path to this folder>/stock-receipts.spec.yaml --scan-only'));
  assert.match(text, /writes nothing/);
});

test('the quiz has 8 to 10 questions and an answer for each', () => {
  const [qs, ans] = read('quiz.md').split('## Answers');
  const questions = [...qs.matchAll(/^(\d+)\. (.+)$/gm)];
  const answers = [...ans.matchAll(/^(\d+)\. (.+)$/gm)];
  assert.ok(questions.length >= 8 && questions.length <= 10, `${questions.length} questions`);
  assert.deepStrictEqual(answers.map((a) => a[1]), questions.map((q) => q[1]));
  for (const a of answers) assert.ok(a[2].length > 5, `answer ${a[1]} is empty`);
  for (const q of questions) assert.ok(q[2].trim().endsWith('?'), `question ${q[1]} is not a question`);
});

test('links in the lesson resolve, and the front matter and changelog are in place', () => {
  const r = checkPlaybook(root);
  assert.deepStrictEqual(r.errors, []);
  for (const f of ['first-safe-import.md', 'column-list.md', 'answer-key.md', 'quiz.md']) {
    const text = read(f);
    for (const m of text.matchAll(/\]\(([^)#\s]+)\)/g)) {
      if (/^https?:/.test(m[1])) continue;
      assert.ok(fs.existsSync(path.resolve(dir, m[1])), `${f}: broken link to ${m[1]}`);
    }
  }
  const log = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  assert.ok(log.includes('onboarding/safe-import/first-safe-import.md'));
});

test('the omitted steps claims file has the first-import claim, and the lesson covers every step', () => {
  const claims = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'omitted-steps.claims.txt'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(claims, /When: first import\nNeeds: back up\nNeeds: dry run\nNeeds: count/);
  const { check: omitted, readPlaybook } = require('../scripts/omitted-steps.js');
  const r = omitted(readPlaybook(root), claims);
  const claim = r.claims.find((c) => c.when === 'first import');
  assert.ok(claim, 'the first-import claim was not read');
  const lesson = claim.pages.find((p) => p.page === 'first-safe-import');
  assert.ok(lesson, 'the lesson does not make the claim');
  assert.deepStrictEqual(lesson.steps.map((s) => s.state), ['here', 'here', 'here']);
  for (const p of claim.pages) assert.strictEqual(p.missing, 0, `${p.page} leaves out a step of the first-import claim`);
});

test('the lesson says built-in mistakes, never planted or seeded', () => {
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md'))) {
    assert.doesNotMatch(read(f), /planted|seeded/i, `${f} says planted or seeded`);
  }
});
