[![Release Notes: What changed, why it matters, what to tell customers.](../../docs/assets/banner-release-notes.svg)](README.md)

# Release Notes

One page for each Tasklane release that customers will notice, written for the support and success team: what changed, why it matters, what to tell customers and what is not promised.

[← Back to the playbook overview](../../README.md)

## What is in this folder

| File | What it is | What it is for |
| --- | --- | --- |
| [2026-10-reminder-snooze.md](2026-10-reminder-snooze.md) | Release 4.1: Reminder Snooze (released 2026-10-14) | Telling customers how snooze works (15 minutes, one hour or tomorrow morning, up to three times) |
| [2026-11-saved-filters.md](2026-11-saved-filters.md) | Release 4.2: Saved Filters (released 2026-11-09) | Telling customers how saved filters work, and not promising sharing |

Each note has front matter (`owner`, `last_reviewed`, `applies_to`) and five sections: What Changed, Why It Matters, What To Tell Customers, Known Limits and Guides Updated.

## How it fits the release workflow

1. A product change is described in a pull request using the [template](../../.github/PULL_REQUEST_TEMPLATE.md).
2. When it is merged with the `customer-facing` label, the [Release To Knowledge Base](../../.github/workflows/release-to-kb.yml) workflow ([scripts/release-to-kb.js](../../scripts/release-to-kb.js)) opens a review issue for the enablement owner with a draft summary and a checklist.
3. A person reads the draft, writes the release note here, updates the guides and closes the issue. Nothing publishes by itself.

## How it is checked

| Check | What it covers |
| --- | --- |
| `npm run check` ([scripts/check-playbook.js](../../scripts/check-playbook.js)) | Each note has an owner, a review date and a version, its links work, and it is listed in the [changelog](../CHANGELOG.md). A note missing from the changelog fails the build |
| [tests/check-playbook.test.js](../../tests/check-playbook.test.js) | Covers each of those failures, including the missing changelog entry |
| [tests/release-to-kb.test.js](../../tests/release-to-kb.test.js) | The review issue includes the three sections and the checklist, and says so when a section is missing |
| [Check Playbook](../../.github/workflows/check-playbook.yml) workflow | Runs the tests and the checks on every pull request and push to main |

## Add a release note

1. Copy the newest note and name the copy `YYYY-MM-short-name.md`.
2. Update the front matter, the release number and the date, then fill in all five sections. Write in words a customer would use, and say what is not promised.
3. Add an entry to [the changelog](../CHANGELOG.md) with the date and the guides it changed. The file name must appear there.
4. Update the affected guides with a new `last_reviewed` date and `applies_to` version, and list them under Guides Updated.
5. Run `npm test` and `npm run check`.

[← Back to the playbook overview](../../README.md)

*This page was drafted with an AI assistant and corrected by hand. Tasklane and its releases are imaginary.*
