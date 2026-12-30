// Training compliance audit: reads a training records CSV and lists what is overdue, expired, expiring soon or unreadable.
// CSV header: person,course,required_by,completed,valid_months
//   required_by  the date the course had to be done by (YYYY-MM-DD)
//   completed    the date it was done, or empty if not done yet
//   valid_months how long a completion counts, or empty if it never expires
// Run: node scripts/training-audit.js --as-of 2026-12-31 [--file <csv>] [--soon 30] [--strict]
// --as-of is required (a date, or the word today), so the same file and date always give the same answer.
// Exit codes: 0 report printed, 1 findings with --strict, 2 bad input. Read-only. All sample data is mock.
const fs = require('fs');
const path = require('path');

const HEADER = ['person', 'course', 'required_by', 'completed', 'valid_months'];
const DAY_MS = 86400000;
const DEFAULT_SOON = 30;
const DEFAULT_FILE = path.resolve(__dirname, '..', 'playbook', 'compliance', 'sample-training-records.csv');

class InputError extends Error {}

function parseDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || '');
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? d : null;
}

function resolveAsOf(asOf, now = () => new Date()) {
  if (asOf !== 'today') return asOf;
  const d = now();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function addMonths(date, months) {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}
const iso = (d) => d.toISOString().slice(0, 10);

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim() !== '');
  if (!lines.length) throw new InputError('The records file is empty');
  const head = lines[0].split(',').map((s) => s.trim());
  if (head.join(',') !== HEADER.join(',')) throw new InputError(`The header must be ${HEADER.join(',')}`);
  return lines.slice(1).map((l, i) => ({ line: i + 2, cells: l.split(',').map((s) => s.trim()) }));
}

// Returns { findings, checked }. A finding is { kind, person, course, detail, line }.
function audit(csvText, asOf, soonDays = DEFAULT_SOON) {
  const today = parseDate(asOf);
  if (!today) throw new InputError(`--as-of must be a date such as 2026-12-31 (got ${asOf})`);
  const findings = [];
  const rows = parseCsv(csvText);
  for (const { line, cells } of rows) {
    const [person, course, requiredBy, completed, validMonths] = cells;
    const add = (kind, detail) => findings.push({ kind, person, course, detail, line });
    if (cells.length !== HEADER.length || !person || !course) { add('Unreadable', 'wrong number of columns or an empty name'); continue; }
    const due = parseDate(requiredBy);
    if (!due) { add('Unreadable', `required_by is not a date (${requiredBy})`); continue; }
    if (validMonths !== '' && (!Number.isInteger(Number(validMonths)) || Number(validMonths) <= 0)) { add('Unreadable', `valid_months is not a whole number (${validMonths})`); continue; }
    if (completed === '') {
      if (due < today) add('Overdue', `required by ${requiredBy}, ${Math.round((today - due) / DAY_MS)} days ago, not done`);
      continue;
    }
    const done = parseDate(completed);
    if (!done) { add('Unreadable', `completed is not a date (${completed})`); continue; }
    if (done > today) { add('Unreadable', `completed is after the audit date (${completed})`); continue; }
    if (validMonths !== '') {
      const months = Number(validMonths);
      if (!Number.isInteger(months) || months <= 0) { add('Unreadable', `valid_months is not a whole number (${validMonths})`); continue; }
      const expires = addMonths(done, months);
      if (expires <= today) add('Expired', `done ${completed}, expired ${iso(expires)}`);
      else if ((expires - today) / DAY_MS <= soonDays) add('Expiring Soon', `done ${completed}, expires ${iso(expires)}`);
    }
  }
  return { findings, checked: rows.length };
}

function report(result, asOf) {
  const kinds = ['Overdue', 'Expired', 'Expiring Soon', 'Unreadable'];
  const out = [`# Training Compliance Audit as of ${asOf}`, '', `${result.checked} records checked, ${result.findings.length} findings`, ''];
  for (const k of kinds) {
    const list = result.findings.filter((f) => f.kind === k);
    if (!list.length) continue;
    out.push(`## ${k} (${list.length})`);
    for (const f of list) out.push(`- ${f.person}, ${f.course}: ${f.detail} (line ${f.line})`);
    out.push('');
  }
  return out.join('\n');
}

function parseArgs(argv) {
  const o = { file: DEFAULT_FILE, soon: DEFAULT_SOON, strict: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--strict') o.strict = true;
    else if (a === '--as-of' || a === '--file' || a === '--soon') {
      if (i + 1 >= argv.length) throw new InputError(`${a} needs a value`);
      const v = argv[++i];
      if (a === '--as-of') o.asOf = v;
      else if (a === '--file') o.file = path.resolve(v);
      else {
        o.soon = Number(v);
        if (!Number.isInteger(o.soon) || o.soon < 0) throw new InputError('--soon must be a whole number of days');
      }
    } else throw new InputError(`Unknown option ${a}`);
  }
  if (!o.asOf) throw new InputError('--as-of is required (a date, or today)');
  return o;
}

if (require.main === module) {
  try {
    const o = parseArgs(process.argv.slice(2));
    const asOf = resolveAsOf(o.asOf);
    let text;
    try { text = fs.readFileSync(o.file, 'utf8'); } catch (e) { throw new InputError(`Cannot read ${o.file}: ${e.code || e.message}`); }
    const result = audit(text, asOf, o.soon);
    console.log(report(result, asOf));
    process.exit(o.strict && result.findings.length ? 1 : 0);
  } catch (e) {
    if (!(e instanceof InputError)) throw e;
    console.error(e.message);
    process.exit(2);
  }
}

module.exports = { audit, report, parseArgs, parseDate, addMonths, resolveAsOf, InputError, HEADER };
