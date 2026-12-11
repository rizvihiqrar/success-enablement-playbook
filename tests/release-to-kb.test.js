const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { section, buildIssue, prompts } = require('../scripts/release-to-kb.js');

const body = [
  '## What Changed',
  'Saved filters.',
  '',
  '## Why It Matters',
  'Teams rebuilt filters every day.',
  '',
  '## What To Tell Customers',
  'Filters are private for now.',
  '',
  '## Checklist',
  '- [ ] done',
].join('\r\n');

test('section reads the text under one heading and stops at the next', () => {
  assert.strictEqual(section(body, 'What Changed'), 'Saved filters.');
  assert.strictEqual(section(body, 'What To Tell Customers'), 'Filters are private for now.');
});

test('section returns an empty string when the heading is missing', () => {
  assert.strictEqual(section('no headings here', 'What Changed'), '');
  assert.strictEqual(section(null, 'What Changed'), '');
});

test('buildIssue includes all three sections, the checklist and the pull request link', () => {
  const issue = buildIssue({ number: 7, title: 'Add saved filters', html_url: 'https://example.com/pr/7', body });
  assert.strictEqual(issue.title, 'Enablement review: Add saved filters (PR #7)');
  for (const text of ['Saved filters.', 'Teams rebuilt filters every day.', 'Filters are private for now.', 'Review Checklist', 'https://example.com/pr/7']) {
    assert.ok(issue.body.includes(text), `missing: ${text}`);
  }
});

test('buildIssue says a section is missing instead of leaving a blank', () => {
  const issue = buildIssue({ number: 8, title: 'Quiet change', html_url: 'https://example.com/pr/8', body: '## What Changed\nSomething.' });
  assert.ok(issue.body.includes('Missing in the pull request'));
});

test('a section still holding the template prompt counts as missing', () => {
  const template = fs.readFileSync(path.join(__dirname, '..', '.github', 'PULL_REQUEST_TEMPLATE.md'), 'utf8').replace(/\r\n/g, '\n');
  const issue = buildIssue({ number: 9, title: 'Unedited', html_url: 'https://example.com/pr/9', body: template });
  assert.strictEqual(issue.body.split('Missing in the pull request').length - 1, 3);
  for (const prompt of Object.values(prompts())) {
    assert.ok(prompt.length > 20, 'the template has a prompt under every heading');
    assert.ok(!issue.body.includes(prompt), `copied in as the answer: ${prompt}`);
  }
});

test('a half-filled pull request only flags the sections left as the prompt', () => {
  const template = fs.readFileSync(path.join(__dirname, '..', '.github', 'PULL_REQUEST_TEMPLATE.md'), 'utf8').replace(/\r\n/g, '\n');
  const half = template.replace(/## What Changed\n\n.*\n/, '## What Changed\n\nSaved filters.\n');
  const issue = buildIssue({ number: 10, title: 'Half', html_url: 'https://example.com/pr/10', body: half });
  assert.ok(issue.body.includes('Saved filters.'));
  assert.strictEqual(issue.body.split('Missing in the pull request').length - 1, 2);
});

test('a kept prompt with an answer under it keeps only the answer, and a template that is gone does not crash', () => {
  const template = fs.readFileSync(path.join(__dirname, '..', '.github', 'PULL_REQUEST_TEMPLATE.md'), 'utf8').replace(/\r\n/g, '\n');
  const kept = prompts()['What Changed'];
  const body = template.replace(kept, kept + '\n\nSaved filters.');
  const issue = buildIssue({ number: 11, title: 'Kept', html_url: 'https://example.com/pr/11', body });
  assert.ok(issue.body.includes('Saved filters.'));
  assert.ok(!issue.body.includes(kept));
  assert.deepStrictEqual(prompts(''), { 'What Changed': '', 'Why It Matters': '', 'What To Tell Customers': '' });
});
