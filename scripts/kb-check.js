// Checks the support knowledge base in playbook/knowledge-base/ so articles cannot quietly go stale or broken.
// Finds: an article missing a required section or an empty one, a missing front matter field, a review date that is not a date
// or is older than N days, a link to a file or article that is not there, an image with no alt text, an error-lookup row that
// points to an article that does not exist, and an article that no lookup row points to. Read-only. Every example is invented.
//
// Run: node scripts/kb-check.js --as-of today   (or a date such as 2026-12-28) [--max-age 90] [--root <folder>]
// --as-of is required, so the same files and the same date always give the same answer. The clock is read only when you write
// --as-of today (what npm run check does, so reviews can go stale); the tests use fixed dates.
// Exit codes: 0 clean, 1 problems found, 2 bad input (missing option, bad date, folder or file that cannot be read).
const fs = require('fs');
const path = require('path');

const REQUIRED_FIELDS = ['title', 'product_area', 'last_reviewed', 'owner'];
const REQUIRED_SECTIONS = ['Symptom', 'Cause', 'Fix', 'If That Does Not Work', 'Related Articles'];
const LOOKUP_HEADER = ['error', 'meaning', 'article'];
const LOOKUP_FILE = 'error-lookup.csv';
const TEMPLATE_FILE = 'article-template.md';
const DEFAULT_MAX_AGE = 90;
const DAY_MS = 86400000;
const ARTICLE_NAME = /^kb-.*\.md$/; // README.md, the template and any other page are not articles

// 'today' is the only word --as-of accepts instead of a date; it is read from the clock here and nowhere else.
function resolveAsOf(asOf, now = () => new Date()) {
  if (asOf !== 'today') return asOf;
  const d = now();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Bad input is its own kind of error, so the command line can exit 2 for it and 1 for problems in the articles.
class InputError extends Error {}

// Reads a text file as LF-only text with no byte order mark, so CRLF files and BOM files give the same answer.
function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  } catch (e) {
    throw new InputError(`Cannot read ${file}: ${e.code || e.message}`);
  }
}

function isFile(file) {
  try { return fs.statSync(file).isFile(); } catch { return false; }
}

// "2026-12-28" as a UTC time, or NaN when it is not a real calendar date (so 2026-02-30 is not accepted).
function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? '').trim());
  if (!m) return NaN;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? t : NaN;
}

// Front matter is the block between two --- lines at the top. Fields go in a Map, never a plain object, so a field called
// constructor or __proto__ is only a name and cannot reach anything inherited.
function splitFrontMatter(lines) {
  const fields = new Map();
  if (lines[0] === undefined || lines[0].trim() !== '---') return { fields, bodyStart: 0, found: false };
  let end = -1;
  for (let i = 1; i < lines.length; i += 1) if (lines[i].trim() === '---') { end = i; break; }
  if (end < 0) return { fields, bodyStart: 0, found: false };
  for (let i = 1; i < end; i += 1) {
    const m = /^([A-Za-z_][\w-]*)\s*:\s*([^\n]*)$/.exec(lines[i]);
    if (m && !fields.has(m[1].toLowerCase())) fields.set(m[1].toLowerCase(), m[2].trim().replace(/^(["'])(.*)\1$/, '$2'));
  }
  return { fields, bodyStart: end + 1, found: true };
}

// A small CSV reader: quoted cells may hold commas, line breaks and "" for a quote. Returns rows with their line numbers.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let startLine = 1;
  let any = false;
  const endRow = () => { row.push(cell); if (any || row.length > 1 || row[0] !== '') rows.push({ line: startLine, cells: row }); row = []; cell = ''; any = false; };
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i += 1; } else if (c === '"') quoted = false; else { cell += c; if (c === '\n') line += 1; }
    } else if (c === '"' && cell === '') { quoted = true; any = true; } else if (c === ',') { row.push(cell); cell = ''; any = true; } else if (c === '\n') { endRow(); line += 1; startLine = line; } else cell += c;
  }
  if (quoted) throw new InputError(`${LOOKUP_FILE} has a quote on line ${startLine} that never closes`);
  if (cell !== '' || row.length) endRow();
  return rows;
}

const plainText = (s) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`~]/g, '').replace(/\s+/g, ' ').trim();

// Reads one article. Lines inside code fences are ignored for headings and links.
function readArticle(file, id) {
  const lines = readText(file).split('\n');
  const fm = splitFrontMatter(lines);
  const sections = new Map(); // lower-case heading -> { heading, line, text }
  const refs = []; // links and images found in the body
  let fence = null;
  let current = null;
  for (let i = fm.bodyStart; i < lines.length; i += 1) {
    const line = lines[i];
    const f = /^\s*(```|~~~)/.exec(line);
    if (f) { fence = fence === null ? f[1] : fence === f[1] ? null : fence; if (current) current.text += `${line}\n`; continue; }
    if (fence !== null) { if (current) current.text += `${line}\n`; continue; }
    const h = /^##\s+(.*?)\s*#*\s*$/.exec(line);
    if (h) {
      const key = h[1].toLowerCase();
      current = sections.has(key) ? null : { heading: h[1], line: i + 1, text: '' };
      if (current) sections.set(key, current);
      continue;
    }
    if (current) current.text += `${line}\n`;
    const stripped = line.replace(/`[^`]*`/g, '');
    for (const m of stripped.matchAll(/(!?)\[([^\]]*)\]\(\s*([^)\s]*)(?:\s+"[^"]*")?\s*\)/g)) refs.push({ image: m[1] === '!', text: m[2], target: m[3], line: i + 1 });
    for (const m of stripped.matchAll(/<img\b[^>]*>/gi)) {
      const alt = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[0]);
      const src = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[0]);
      refs.push({ image: true, text: alt ? (alt[1] ?? alt[2]) : '', target: src ? (src[1] ?? src[2]) : '', line: i + 1, html: true });
    }
  }
  const symptom = sections.get('symptom');
  return { id, file, rel: `${id}.md`, fields: fm.fields, hasFrontMatter: fm.found, sections, refs, symptom: symptom ? plainText(symptom.text) : '' };
}

// Every article in the folder (flat, one .md per article, the template left out) and the error lookup rows.
function loadKb(root) {
  let names;
  try {
    names = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isFile() && ARTICLE_NAME.test(e.name)).map((e) => e.name).sort();
  } catch (e) {
    throw new InputError(`Cannot read the knowledge base folder ${root}: ${e.code || e.message}`);
  }
  const articles = names.map((n) => readArticle(path.join(root, n), n.slice(0, -3)));
  const lookupPath = path.join(root, LOOKUP_FILE);
  const rows = parseCsv(readText(lookupPath));
  return { articles, lookup: { header: rows[0] ?? null, rows: rows.slice(1) } };
}

function checkKb({ root, asOf: asOfIn, maxAge = DEFAULT_MAX_AGE, now }) {
  const asOf = resolveAsOf(asOfIn, now);
  const asOfMs = parseDate(asOf);
  if (Number.isNaN(asOfMs)) throw new InputError('--as-of must be today or a real date written like 2026-12-28');
  if (!Number.isInteger(maxAge) || maxAge < 0) throw new InputError('--max-age must be a whole number of days, 0 or more');
  const { articles, lookup } = loadKb(root);
  const problems = [];
  const add = (file, line, code, message) => problems.push({ file, line, code, message });
  const ids = new Set(articles.map((a) => a.id));

  for (const a of articles) {
    if (!a.hasFrontMatter) add(a.rel, 1, 'missing-field', 'has no front matter block');
    else for (const f of REQUIRED_FIELDS) if (!a.fields.get(f)) add(a.rel, 1, 'missing-field', `front matter has no ${f}`);
    const reviewed = a.fields.get('last_reviewed');
    if (reviewed) {
      const t = parseDate(reviewed);
      if (Number.isNaN(t)) add(a.rel, 1, 'bad-date', `last_reviewed is not a real date (${reviewed})`);
      else {
        const age = Math.round((asOfMs - t) / DAY_MS);
        if (age < 0) add(a.rel, 1, 'future-date', `last_reviewed ${reviewed} is after ${asOf}`);
        else if (age > maxAge) add(a.rel, 1, 'stale', `last reviewed ${age} days before ${asOf}, more than ${maxAge}`);
      }
    }
    for (const s of REQUIRED_SECTIONS) {
      const found = a.sections.get(s.toLowerCase());
      if (!found) add(a.rel, 1, 'missing-section', `has no "${s}" section`);
      else if (!found.text.trim()) add(a.rel, found.line, 'empty-section', `the "${s}" section is empty`);
    }
    for (const r of a.refs) {
      if (r.image && !r.text.trim()) add(a.rel, r.line, 'image-no-alt', `image ${r.target || '(no file)'} has no alt text`);
      const t = r.target;
      if (!t || /^[a-z][a-z0-9+.-]*:/i.test(t) || t.startsWith('//') || t.startsWith('#')) continue; // web, mail and same-page links are not checked here
      let file = t.split('#')[0].split('?')[0];
      if (!file) continue;
      try { file = decodeURIComponent(file); } catch { /* keep the raw text */ }
      if (isFile(path.resolve(path.dirname(a.file), file))) continue;
      if (r.image) add(a.rel, r.line, 'broken-link', `image file ${file} is not there`);
      else if (file.toLowerCase().endsWith('.md')) add(a.rel, r.line, 'missing-article', `links to ${file}, which is not an article here`);
      else add(a.rel, r.line, 'broken-link', `link to ${file} goes nowhere`);
    }
  }

  const named = new Set();
  const header = lookup.header ? lookup.header.cells.map((c) => c.trim().toLowerCase()) : [];
  if (header.join(',') !== LOOKUP_HEADER.join(',')) add(LOOKUP_FILE, 1, 'lookup-bad-row', `the first line must be ${LOOKUP_HEADER.join(',')}`);
  else {
    for (const row of lookup.rows) {
      const [error, , article] = row.cells.map((c) => c.trim());
      if (row.cells.length !== 3) add(LOOKUP_FILE, row.line, 'lookup-bad-row', `has ${row.cells.length} cells, not 3`);
      else if (!error) add(LOOKUP_FILE, row.line, 'lookup-bad-row', 'has no error text');
      else if (!ids.has(article)) add(LOOKUP_FILE, row.line, 'lookup-unknown-article', `points to article "${article}", which does not exist`);
      else named.add(article);
    }
    for (const a of articles) if (!named.has(a.id)) add(a.rel, 1, 'not-in-lookup', `is not in ${LOOKUP_FILE}`);
  }
  problems.sort((x, y) => x.file.localeCompare(y.file) || x.line - y.line || x.code.localeCompare(y.code));
  return { articles: articles.length, problems, asOf };
}

// Takes only the options it knows. A name is looked up in a list, never as a key on an object, so --constructor is just unknown.
function parseArgs(argv) {
  const known = ['--root', '--as-of', '--max-age'];
  const got = new Map();
  for (let i = 0; i < argv.length; i += 2) {
    if (!known.includes(argv[i])) throw new InputError(`Unknown option ${argv[i]}. Use ${known.join(', ')}.`);
    if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new InputError(`${argv[i]} needs a value`);
    got.set(argv[i], argv[i + 1]);
  }
  if (!got.has('--as-of')) throw new InputError('--as-of is required: write today or a date such as 2026-12-28');
  const age = got.has('--max-age') ? got.get('--max-age') : String(DEFAULT_MAX_AGE);
  if (!/^\d+$/.test(age)) throw new InputError('--max-age must be a whole number of days, 0 or more');
  return { root: path.resolve(got.get('--root') ?? path.join(__dirname, '..', 'playbook', 'knowledge-base')), asOf: got.get('--as-of'), maxAge: Number(age) };
}

if (require.main === module) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const { articles, problems, asOf } = checkKb(opts);
    for (const p of problems) console.log(`${p.file}:${p.line}: ${p.message}`);
    console.log(`Knowledge base: ${articles} ${articles === 1 ? 'article' : 'articles'} checked as of ${asOf}, ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}`);
    process.exitCode = problems.length ? 1 : 0;
  } catch (e) {
    if (!(e instanceof InputError)) throw e;
    console.error(`Knowledge base check: ${e.message}`);
    process.exitCode = 2;
  }
}

module.exports = { checkKb, resolveAsOf, loadKb, parseArgs, parseCsv, parseDate, splitFrontMatter, InputError, REQUIRED_FIELDS, REQUIRED_SECTIONS, LOOKUP_FILE, DEFAULT_MAX_AGE };
