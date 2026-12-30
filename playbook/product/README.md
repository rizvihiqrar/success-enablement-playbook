[![Product: Roadmap and design write-ups.](../../docs/assets/banner-product.svg)](README.md)

# Product

Two write-up guides for product and engineering decisions: turning customer calls into a ranked roadmap, and keeping the reason for a design choice.

[← Back to the playbook overview](../../README.md)

## What is in this folder

| File | What it is | What it is for |
| --- | --- | --- |
| [roadmap-discovery-writeup.md](roadmap-discovery-writeup.md) | A five-heading structure, RICE scoring and a worked example on nine mock discovery calls | Showing a manager what to build first and why |
| [trade-off-writeups.md](trade-off-writeups.md) | A seven-heading template and two worked examples, reminders delivery and a saved filter limit | Keeping the reason for a design choice and when to revisit it |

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
