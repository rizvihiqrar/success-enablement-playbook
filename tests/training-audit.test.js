const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { audit, report, parseArgs, parseDate, addMonths, resolveAsOf, InputError } = require('../scripts/training-audit.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'training-audit.js');
const SAMPLE = path.join(__dirname, '..', 'playbook', 'compliance', 'sample-training-records.csv');
const H = 'person,course,required_by,completed,valid_months\n';
const kinds = (csv, asOf = '2026-12-31') => audit(H + csv, asOf).findings.map((f) => f.kind);

test('a completed course that has not expired is clean', () => {
  assert.deepStrictEqual(kinds('A,C,2026-06-30,2026-06-12,12\n'), []);
});
test('a course never done after its date is overdue', () => {
  assert.deepStrictEqual(kinds('A,C,2026-09-30,,\n'), ['Overdue']);
});
test('a course not done but not yet due is not a finding', () => {
  assert.deepStrictEqual(kinds('A,C,2027-03-01,,\n'), []);
});
test('a completion past its valid months is expired', () => {
  assert.deepStrictEqual(kinds('A,C,2025-06-30,2025-11-02,12\n'), ['Expired']);
});
test('a completion that expires within the window is expiring soon, and on the day is expired', () => {
  assert.deepStrictEqual(kinds('A,C,2026-01-01,2026-01-15,12\n'), ['Expiring Soon']);
  assert.deepStrictEqual(kinds('A,C,2025-01-01,2025-12-31,12\n'), ['Expired']);
});
test('no valid_months means the completion never expires', () => {
  assert.deepStrictEqual(kinds('A,C,2020-01-01,2020-01-02,\n'), []);
});
test('bad dates, bad months, a future completion and short rows are unreadable', () => {
  assert.deepStrictEqual(kinds('A,C,soon,,\nA,C,2026-01-01,2026-13-45,12\nA,C,2026-01-01,2026-01-02,x\nA,C,2026-01-01,2027-05-01,\nA,C\n'),
    ['Unreadable', 'Unreadable', 'Unreadable', 'Unreadable', 'Unreadable']);
});
test('a bad valid_months is unreadable even when the course is not done yet', () => {
  assert.deepStrictEqual(kinds('A,C,2027-03-01,,abc\n'), ['Unreadable']);
});
test('months are counted on the calendar and clamp to the end of a short month', () => {
  assert.strictEqual(addMonths(parseDate('2026-01-31'), 1).toISOString().slice(0, 10), '2026-02-28');
});
test('the sample file gives one finding of each kind as of 2026-12-31', () => {
  const r = audit(fs.readFileSync(SAMPLE, 'utf8'), '2026-12-31');
  assert.strictEqual(r.checked, 8);
  assert.deepStrictEqual(r.findings.map((f) => f.kind).sort(), ['Expired', 'Expiring Soon', 'Overdue', 'Unreadable']);
  assert.ok(report(r, '2026-12-31').includes('Marco Sample, Safe Import Lesson: required by 2026-09-30, 92 days ago'));
});
test('the same file and date always give the same report', () => {
  const t = fs.readFileSync(SAMPLE, 'utf8');
  assert.strictEqual(report(audit(t, '2026-12-31'), 'x'), report(audit(t, '2026-12-31'), 'x'));
});
test('a wrong header, an empty file and a bad --as-of are input errors', () => {
  assert.throws(() => audit('a,b\n1,2\n', '2026-12-31'), InputError);
  assert.throws(() => audit('', '2026-12-31'), InputError);
  assert.throws(() => audit(H, 'tomorrow'), InputError);
});
test('parseArgs needs --as-of and rejects unknown options and a bad --soon', () => {
  assert.throws(() => parseArgs([]), InputError);
  assert.throws(() => parseArgs(['--as-of', '2026-12-31', '--nope']), InputError);
  assert.throws(() => parseArgs(['--as-of', '2026-12-31', '--soon', '-1']), InputError);
  assert.strictEqual(parseArgs(['--as-of', '2026-12-31', '--strict']).strict, true);
});
test('today is read from the clock only when asked for', () => {
  assert.strictEqual(resolveAsOf('today', () => new Date(2027, 0, 5)), '2027-01-05');
  assert.strictEqual(resolveAsOf('2026-12-31', () => { throw new Error('no clock'); }), '2026-12-31');
});
test('the command line exits 0 for a report, 1 for findings with --strict, 2 for bad input', () => {
  const run = (...a) => spawnSync(process.execPath, [SCRIPT, ...a], { encoding: 'utf8' });
  assert.strictEqual(run('--as-of', '2026-12-31').status, 0);
  assert.strictEqual(run('--as-of', '2026-12-31', '--strict').status, 1);
  assert.strictEqual(run('--as-of', '2026-12-31', '--file', 'missing.csv').status, 2);
  assert.strictEqual(run().status, 2);
});
