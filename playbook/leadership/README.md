[![Leadership: Coaching and escalation for team leads.](../../docs/assets/banner-leadership.svg)](README.md)

# Leadership

A guide for a new team lead: when to escalate, what a good escalation note holds, and a weekly coaching conversation with a worked example.

[← Back to the playbook overview](../../README.md)

## What is in this folder

| File | What it is | What it is for |
| --- | --- | --- |
| [escalation-coaching.md](escalation-coaching.md) | When to escalate, a four-line escalation note, the GROW coaching conversation and a mock worked example | A new team lead's first month |

## How it is checked

| Check | What it covers |
| --- | --- |

| [tests/batch1-guides.test.js](../../tests/batch1-guides.test.js) | Each page has an Overview first, an AI-draft note and mock wording, headings are in Title Case, no banned words, and the page is listed in the root README and the changelog |
| [tests/folder-readmes.test.js](../../tests/folder-readmes.test.js) | This README exists, links back, has a banner and mentions every file here |
| `npm run check` ([scripts/check-playbook.js](../../scripts/check-playbook.js)) | Each guide has an owner, a review date and a product version, and every link resolves |

## Add a new guide

1. Create the page here with front matter: `owner`, `last_reviewed` and `applies_to`, and start it with an Overview.
2. Add it to the table above, the root README and [the changelog](../CHANGELOG.md), and to the list in `tests/batch1-guides.test.js`.
3. Run `npm test` and `npm run check`.

[← Back to the playbook overview](../../README.md)

*This page was drafted with an AI assistant and corrected by hand. Tasklane is imaginary, and every example is mock.*
