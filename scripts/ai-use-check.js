// Checks the AI use policy pack in playbook/ai-use/ so the rules and the tool register cannot drift apart.
// Finds: a register row with a bad status, data class or date; a tool that may take Restricted data; a banned tool with a data
// ceiling; a trial tool above Public; a personal account above Public; a missing owner; a review that is overdue or set too far
// ahead; a duplicate tool; a tool in the register that the guide's table lacks (or the reverse, or with another ceiling); a guide
// whose four data classes are not the four the register uses; a tool that needs training but has no training line; a rollout line
// with no week or no owner. Read-only. Every example is invented.
//
// Run: node scripts/ai-use-check.js --as-of today   (or a date such as 2026-12-28) [--root <folder>]
// --as-of is required, so the same files and the same date always give the same answer. The clock is read only when you write
// --as-of today (what npm run check does, so a review can go overdue); the tests use fixed dates.
// Exit codes: 0 clean, 1 problems found, 2 bad input (missing option, bad date, folder or file that cannot be read).
const fs = require('fs');
const path = require('path');
const { resolveAsOf, parseCsv, parseDate, InputError } = require('./kb-check.js');

const CLASSES = ['Public', 'Internal', 'Customer', 'Restricted']; // low to high
const STATUSES = ['approved', 'trial', 'banned'];
const HEADER = ['tool', 'use', 'owner', 'status', 'max_data_class', 'account', 'last_reviewed', 'review_by', 'training'];
const MAX_GAP = { approved: 183, trial: 92 }; // days between last_reviewed and review_by: 6 months, and 3 months for a trial
const DAY_MS = 86400000;
const FILES = { register: 'tools-register.csv', guide: 'ai-use-policy-pack.md', checklist: 'rollout-and-training-checklist.md' };

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  } catch (e) {
    throw new InputError(`Cannot read ${file}: ${e.code || e.message}`);
  }
}

// The text of one "## Heading" section, up to the next "## " heading. Empty when the heading is not there.
function section(text, heading) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.trim().toLowerCase() === `## ${heading}`.toLowerCase());
  if (start < 0) return '';
  const out = [];
  for (let i = start + 1; i < lines.length && !/^## /.test(lines[i]); i += 1) out.push(lines[i]);
  return out.join('\n');
}

// The rows of the first Markdown table in a block of text, as arrays of cell text, without the header and the rule line.
function tableRows(block) {
  const rows = block.split('\n').filter((l) => l.trim().startsWith('|')).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  return rows.slice(2);
}

function checkAiUse({ root, asOf: asOfIn, now }) {
  const asOf = resolveAsOf(asOfIn, now);
  const asOfMs = parseDate(asOf);
  if (Number.isNaN(asOfMs)) throw new InputError('--as-of must be today or a real date written like 2026-12-28');
  const problems = [];
  const add = (file, line, code, message) => problems.push({ file, line, code, message });

  let csv;
  try {
    csv = parseCsv(readText(path.join(root, FILES.register)));
  } catch (e) {
    if (e instanceof InputError) throw new InputError(e.message.replace(/^error-lookup\.csv/, FILES.register));
    throw e;
  }
  const guide = readText(path.join(root, FILES.guide));
  const checklist = readText(path.join(root, FILES.checklist));
  const F = FILES.register;
  if (!csv.length || csv[0].cells.map((c) => c.trim()).join(',') !== HEADER.join(',')) {
    add(F, 1, 'register-header', `the first line must be ${HEADER.join(',')}`);
    return { tools: 0, problems, asOf };
  }

  const tools = new Map();
  for (const r of csv.slice(1)) {
    const c = r.cells.map((x) => x.trim());
    if (c.length !== HEADER.length) { add(F, r.line, 'register-columns', `expected ${HEADER.length} columns, found ${c.length}`); continue; }
    const [tool, , owner, status, ceiling, account, reviewed, reviewBy, training] = c;
    const at = (code, msg) => add(F, r.line, code, `${tool || '(no name)'}: ${msg}`);
    if (!tool) { at('missing-tool', 'the tool has no name'); continue; }
    if (tools.has(tool.toLowerCase())) { at('duplicate-tool', 'listed more than once'); continue; }
    tools.set(tool.toLowerCase(), { tool, status, ceiling, training, line: r.line });
    if (!owner) at('missing-owner', 'no owner');
    if (!STATUSES.includes(status)) at('bad-status', `status ${status} is not one of ${STATUSES.join(', ')}`);
    if (!['company', 'personal'].includes(account)) at('bad-account', `account ${account} is not company or personal`);
    if (!['yes', 'no'].includes(training)) at('bad-training', `training ${training} is not yes or no`);
    const rank = CLASSES.indexOf(ceiling);
    if (status === 'banned') {
      if (ceiling !== 'None') at('banned-allows-data', `a banned tool must have the ceiling None, not ${ceiling}`);
    } else if (ceiling === 'Restricted') {
      at('restricted-allowed', 'no tool may take Restricted data');
    } else if (rank < 0) {
      at('bad-class', `ceiling ${ceiling} is not one of ${CLASSES.slice(0, 3).join(', ')}`);
    } else {
      if (status === 'trial' && rank > 0) at('trial-too-high', `a trial tool may only take Public data, not ${ceiling}`);
      if (account === 'personal' && rank > 0) at('personal-too-high', `a personal account may only see Public data, not ${ceiling}`);
    }
    const rev = parseDate(reviewed);
    const due = parseDate(reviewBy);
    if (Number.isNaN(rev) || Number.isNaN(due)) { at('bad-date', 'last_reviewed and review_by must be real dates written like 2026-12-28'); continue; }
    if (rev > asOfMs) at('future-date', `last_reviewed ${reviewed} is after ${asOf}`);
    if (status !== 'banned' && due < asOfMs) at('overdue', `review was due ${reviewBy}, before ${asOf}; treat the tool as not approved until it is reviewed`);
    const gap = Math.round((due - rev) / DAY_MS);
    if (MAX_GAP[status] && gap > MAX_GAP[status]) at('review-too-far', `the next review is ${gap} days after the last, more than ${MAX_GAP[status]} for a ${status} tool`);
  }

  // The guide's own data classes must be the four the register uses.
  const G = FILES.guide;
  const dataRows = tableRows(section(guide, 'The Four Kinds Of Data'));
  if (dataRows.map((r) => r[0]).join(',') !== CLASSES.join(',')) add(G, 1, 'guide-classes', `the data table must list ${CLASSES.join(', ')} in that order`);

  // The guide's tool table must say what the register says.
  const guideTools = new Map(tableRows(section(guide, 'Approved Tools')).map((r) => [r[0].toLowerCase(), r]));
  for (const t of tools.values()) {
    const row = guideTools.get(t.tool.toLowerCase());
    if (!row) add(G, 1, 'guide-missing-tool', `${t.tool} is in the register but not in the guide's Approved Tools table`);
    else {
      if (row[2] !== t.ceiling) add(G, 1, 'guide-ceiling', `${t.tool}: the guide says ${row[2]}, the register says ${t.ceiling}`);
      const said = /\(trial\)/i.test(row[1]) ? 'trial' : /\(banned\)/i.test(row[1]) ? 'banned' : 'approved';
      if (said !== t.status) add(G, 1, 'guide-status', `${t.tool}: the guide shows it as ${said}, the register says ${t.status}`);
    }
  }
  for (const [key, row] of guideTools) if (!tools.has(key)) add(G, 1, 'guide-extra-tool', `${row[0]} is in the guide's table but not in the register`);
  const review = section(guide, 'Review It');
  if (!/every 6 months/i.test(review) || !/trial tools every 3 months/i.test(review)) add(G, 1, 'guide-cadence', 'the Review It section must say every 6 months and trial tools every 3 months, the cadences the check enforces');

  // Training: every tool that needs it has a line. Rollout: every line names a week and an owner.
  const C = FILES.checklist;
  const trainingBlock = section(checklist, 'Training');
  for (const t of tools.values()) {
    if (t.training === 'yes' && !new RegExp(`^- \\[[ x]\\] Tool: ${t.tool.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:`, 'im').test(trainingBlock)) {
      add(C, 1, 'training-missing', `${t.tool} needs training in the register but has no Tool: line in the Training section`);
    }
  }
  const lines = checklist.split('\n');
  const start = lines.findIndex((l) => l.trim() === '## Rollout');
  const weeks = new Set();
  for (let i = start + 1; start >= 0 && i < lines.length && !/^## /.test(lines[i]); i += 1) {
    if (!/^- \[[ x]\]/.test(lines[i])) {
      if (/^\s*[-*+]\s/.test(lines[i])) add(C, i + 1, 'rollout-line', 'a rollout line must start with - [ ]');
      continue;
    }
    const m = /^- \[[ x]\] Week ([1-4]) \(([^)]+)\): \S/.exec(lines[i]);
    if (!m) add(C, i + 1, 'rollout-line', 'a rollout line must read "Week 1 to 4 (Owner): what to do"');
    else weeks.add(m[1]);
  }
  for (const w of ['1', '2', '3', '4']) if (!weeks.has(w)) add(C, 1, 'rollout-week', `no rollout line for week ${w}`);

  return { tools: tools.size, problems, asOf };
}

function parseArgs(argv) {
  const known = ['--root', '--as-of'];
  const got = new Map();
  for (let i = 0; i < argv.length; i += 2) {
    if (!known.includes(argv[i])) throw new InputError(`Unknown option ${argv[i]}. Use ${known.join(', ')}.`);
    if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new InputError(`${argv[i]} needs a value`);
    got.set(argv[i], argv[i + 1]);
  }
  if (!got.has('--as-of')) throw new InputError('--as-of is required: write today or a date such as 2026-12-28');
  return { root: path.resolve(got.get('--root') ?? path.join(__dirname, '..', 'playbook', 'ai-use')), asOf: got.get('--as-of') };
}

if (require.main === module) {
  try {
    const { tools, problems, asOf } = checkAiUse(parseArgs(process.argv.slice(2)));
    for (const p of problems) console.log(`${p.file}:${p.line}: ${p.message}`);
    console.log(`AI use pack: ${tools} ${tools === 1 ? 'tool' : 'tools'} checked as of ${asOf}, ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}`);
    process.exitCode = problems.length ? 1 : 0;
  } catch (e) {
    if (!(e instanceof InputError)) throw e;
    console.error(`AI use check: ${e.message}`);
    process.exitCode = 2;
  }
}

module.exports = { checkAiUse, parseArgs, CLASSES, HEADER, FILES };
