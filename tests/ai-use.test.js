const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { checkAiUse, parseArgs, CLASSES } = require('../scripts/ai-use-check.js');
const { checkPlaybook } = require('../scripts/check-playbook.js');

const SOURCE = path.join(__dirname, '..', 'playbook', 'ai-use');
const SCRIPT = path.join(__dirname, '..', 'scripts', 'ai-use-check.js');
const AS_OF = '2026-12-28';
const read = (f) => fs.readFileSync(path.join(SOURCE, f), 'utf8').replace(/\r\n/g, '\n');

// A copy of the real pack in a temp folder, with changes: each change is [file, old text, new text] and must match once.
function pack(...changes) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aiuse-'));
  for (const f of fs.readdirSync(SOURCE)) fs.writeFileSync(path.join(root, f), read(f));
  for (const [file, from, to, all] of changes) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    if (!all) assert.strictEqual(text.split(from).length - 1, 1, `${from} must occur once in ${file}`);
    fs.writeFileSync(path.join(root, file), text.split(from).join(to));
  }
  return root;
}
const REG = 'tools-register.csv';
const GUIDE = 'ai-use-policy-pack.md';
const LIST = 'rollout-and-training-checklist.md';
const codes = (root, asOf = AS_OF) => checkAiUse({ root, asOf }).problems.map((p) => p.code);
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

test('the real pack is clean, with five tools', () => {
  const r = checkAiUse({ root: SOURCE, asOf: AS_OF });
  assert.deepStrictEqual(r.problems, []);
  assert.strictEqual(r.tools, 5);
});

test('the guide has its sections in order and the four kinds of data', () => {
  const heads = [...read(GUIDE).matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  assert.deepStrictEqual(heads, ['Who This Is For', 'The Four Kinds Of Data', 'Approved Tools', 'Rules For Every Tool', 'Roll It Out', 'Train People', 'Review It', 'When Something Goes Wrong']);
  assert.deepStrictEqual(CLASSES, ['Public', 'Internal', 'Customer', 'Restricted']);
});

test('the guide says Restricted data goes in no tool and tells people who to tell', () => {
  const t = read(GUIDE);
  assert.match(t, /Never type Restricted data into any tool/);
  assert.match(t, /Tell the tool owner at once/);
});

test('the pack is linked from the changelog and the troubleshooting guide, and the playbook check passes', () => {
  const root = path.join(__dirname, '..', 'playbook');
  assert.deepStrictEqual(checkPlaybook(root).errors, []);
  assert.ok(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes('ai-use/ai-use-policy-pack.md'));
  assert.ok(fs.readFileSync(path.join(root, 'troubleshooting', 'web-troubleshooting-for-support.md'), 'utf8').includes('../ai-use/ai-use-policy-pack.md'));
});

test('deliberate break: a tool that may take Restricted data is caught', () => {
  // the guide's table still says Internal, so the drift is reported too
  assert.deepStrictEqual(codes(pack([REG, 'Notewise,Meeting notes and action lists,Iqrar Rizvi,approved,Internal', 'Notewise,Meeting notes and action lists,Iqrar Rizvi,approved,Restricted'])), ['restricted-allowed', 'guide-ceiling']);
});

test('deliberate break: a banned tool with a data ceiling is caught', () => {
  assert.deepStrictEqual(codes(pack([REG, 'banned,None', 'banned,Public'])), ['banned-allows-data', 'guide-ceiling']);
});

test('deliberate break: a trial tool above Public is caught', () => {
  const root = pack([REG, 'trial,Public', 'trial,Internal'], [GUIDE, '| Pocket Scribe | Voice notes turned into text (trial) | Public |', '| Pocket Scribe | Voice notes turned into text (trial) | Internal |']);
  assert.deepStrictEqual(codes(root), ['trial-too-high']);
});

test('deliberate break: a personal account above Public is caught', () => {
  const root = pack([REG, 'Customer,company', 'Customer,personal']);
  assert.deepStrictEqual(codes(root), ['personal-too-high']);
});

test('deliberate break: a missing owner, a bad status and a bad class are each caught', () => {
  assert.deepStrictEqual(codes(pack([REG, 'DraftDesk,Wording help for public posts and web pages,Iqrar Rizvi', 'DraftDesk,Wording help for public posts and web pages,'])), ['missing-owner']);
  assert.deepStrictEqual(codes(pack([REG, 'Notewise,Meeting notes and action lists,Iqrar Rizvi,approved', 'Notewise,Meeting notes and action lists,Iqrar Rizvi,allowed'])), ['bad-status', 'guide-status']);
  assert.deepStrictEqual(codes(pack([REG, 'approved,Internal', 'approved,Secret'])), ['bad-class', 'guide-ceiling']);
});

test('deliberate break: a duplicate tool and a short row are caught', () => {
  assert.ok(codes(pack([REG, 'DraftDesk,Wording', 'Notewise,Wording'])).includes('duplicate-tool'));
  assert.ok(codes(pack([REG, 'Notewise,Meeting notes and action lists,Iqrar Rizvi,approved,Internal,company,2026-12-28,2027-06-26,yes', 'Notewise,Meeting notes and action lists,Iqrar Rizvi'])).includes('register-columns'));
});

test('an overdue review is caught, and the same files pass the day before', () => {
  assert.deepStrictEqual(codes(pack(), '2027-06-27'), ['overdue', 'overdue', 'overdue', 'overdue']);
  assert.deepStrictEqual(codes(pack(), '2027-06-26'), ['overdue']); // only the trial tool, due 2027-03-28
  assert.deepStrictEqual(codes(pack(), '2027-03-28'), []);
});

test('a review set too far ahead is caught: 6 months for an approved tool, 3 for a trial', () => {
  assert.deepStrictEqual(codes(pack([REG, 'Notewise,Meeting notes and action lists,Iqrar Rizvi,approved,Internal,company,2026-12-28,2027-06-26', 'Notewise,Meeting notes and action lists,Iqrar Rizvi,approved,Internal,company,2026-12-28,2027-07-30'])), ['review-too-far']);
  assert.deepStrictEqual(codes(pack([REG, 'trial,Public,company,2026-12-28,2027-03-28', 'trial,Public,company,2026-12-28,2027-04-28'])), ['review-too-far']);
});

test('a bad or future date is caught', () => {
  assert.deepStrictEqual(codes(pack([REG, 'Notewise,Meeting notes and action lists,Iqrar Rizvi,approved,Internal,company,2026-12-28', 'Notewise,Meeting notes and action lists,Iqrar Rizvi,approved,Internal,company,2026-02-30'])), ['bad-date']);
  assert.ok(codes(pack(), '2026-12-01').includes('future-date'));
});

test('deliberate break: the guide and the register disagree', () => {
  assert.deepStrictEqual(codes(pack([GUIDE, '| Notewise | Meeting notes and action lists | Internal |', '| Notewise | Meeting notes and action lists | Customer |'])), ['guide-ceiling']);
  assert.deepStrictEqual(codes(pack([GUIDE, '| DraftDesk | Wording help for public posts and web pages | Public |\n', ''])), ['guide-missing-tool']);
  assert.deepStrictEqual(codes(pack([GUIDE, '| FreeGen Images | Not allowed (banned) | None |', '| FreeGen Images | Not allowed (banned) | None |\n| Ghost Writer | Anything | Public |'])), ['guide-extra-tool']);
});

test('deliberate break: the guide shows a different status from the register', () => {
  assert.deepStrictEqual(codes(pack([GUIDE, 'Voice notes turned into text (trial)', 'Voice notes turned into text'])), ['guide-status']);
  assert.deepStrictEqual(codes(pack([GUIDE, 'Not allowed (banned)', 'Picture maker'])), ['guide-status']);
  assert.deepStrictEqual(codes(pack([REG, 'Notewise,Meeting notes and action lists,Iqrar Rizvi,approved', 'Notewise,Meeting notes and action lists,Iqrar Rizvi,trial'])), ['trial-too-high', 'review-too-far', 'guide-status']);
});

test('a broken register names the register, not another file', () => {
  const r = run('--as-of', AS_OF, '--root', pack([REG, 'DraftDesk,Wording', 'DraftDesk,"Wording']));
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /tools-register\.csv has a quote/);
});

test('a bullet in another style in the rollout list is caught', () => {
  assert.deepStrictEqual(codes(pack([LIST, '- [ ] Week 2 (Team leads): list the AI tools', '* [ ] Week 2 (Team leads): list the AI tools'])), ['rollout-line']);
});

test('deliberate break: the guide changes its data classes or its review cadence', () => {
  assert.deepStrictEqual(codes(pack([GUIDE, '| Restricted | Anything', '| Secret | Anything'])), ['guide-classes']);
  assert.deepStrictEqual(codes(pack([GUIDE, '6 months', 'a year', true])), ['guide-cadence']);
  assert.deepStrictEqual(codes(pack([GUIDE, 'trial tools every 3 months', 'trial tools every 6 months'])), ['guide-cadence']);
});

test('deliberate break: a tool that needs training but has no line, and a bad rollout line', () => {
  assert.deepStrictEqual(codes(pack([LIST, '- [ ] Tool: Notewise: show where meeting notes are stored and who can read them\n', ''])), ['training-missing']);
  assert.deepStrictEqual(codes(pack([LIST, 'Week 3 (Tool owners): close', 'Week 3: close'])), ['rollout-line']);
  assert.ok(codes(pack([LIST, '- [ ] Week 4 (Enablement owner): read the first mistake reports and fix any rule that was unclear\n- [ ] Week 4 (Tool owners): confirm each tool\'s review date is set in the register\n', ''])).includes('rollout-week'));
});

test('a register with the wrong first line stops the check', () => {
  assert.deepStrictEqual(codes(pack([REG, 'tool,use,owner', 'name,use,owner'])), ['register-header']);
});

test('command line: exit 0 on the real pack, 1 on a broken one, 2 on bad input', () => {
  assert.strictEqual(run('--as-of', AS_OF).status, 0);
  const bad = run('--as-of', AS_OF, '--root', pack([REG, 'approved,Internal', 'approved,Restricted']));
  assert.strictEqual(bad.status, 1);
  assert.match(bad.stdout, /no tool may take Restricted data/);
  assert.strictEqual(run().status, 2);
  assert.strictEqual(run('--as-of', 'someday').status, 2);
  assert.strictEqual(run('--as-of', AS_OF, '--bogus', 'x').status, 2);
  assert.strictEqual(run('--as-of', AS_OF, '--root', path.join(os.tmpdir(), 'no-such-pack-folder')).status, 2);
});

test('parseArgs reads only the options it knows', () => {
  assert.throws(() => parseArgs(['--constructor', 'x']), /Unknown option/);
  assert.throws(() => parseArgs(['--as-of']), /needs a value/);
});
