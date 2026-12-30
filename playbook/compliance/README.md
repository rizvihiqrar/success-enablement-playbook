[![Compliance: Training audits with a check.](../../docs/assets/banner-compliance.svg)](README.md)

# Compliance

A training compliance audit: a guide, a one-page checklist, a mock records file and a script that lists what is overdue, expired or expiring soon.

[← Back to the playbook overview](../../README.md)

## What is in this folder

| File | What it is | What it is for |
| --- | --- | --- |
| [training-compliance-audit.md](training-compliance-audit.md) | The records file, how to run the check, what each finding means and a worked example | Running the monthly audit |
| [training-audit-checklist.md](training-audit-checklist.md) | A printable checklist for before, during and after the audit | The audit ticket |
| [sample-training-records.csv](sample-training-records.csv) | Eight mock records, with one finding of each kind as of 2026-12-31 | Trying the check and its tests |

## How it is checked

| Check | What it covers |
| --- | --- |
| `npm run audit` ([scripts/training-audit.js](../../scripts/training-audit.js)) | Lists Overdue, Expired, Expiring Soon and Unreadable records; `--strict` exits 1 on any finding; bad input exits 2 |
| [tests/training-audit.test.js](../../tests/training-audit.test.js) | Each finding kind, the calendar rule for months, the exit codes and the sample file |
| [tests/batch1-guides.test.js](../../tests/batch1-guides.test.js) | Each page has an Overview first, an AI-draft note and mock wording, headings are in Title Case, no banned words, and the page is listed in the root README and the changelog |
| [tests/folder-readmes.test.js](../../tests/folder-readmes.test.js) | This README exists, links back, has a banner and mentions every file here |
| `npm run check` ([scripts/check-playbook.js](../../scripts/check-playbook.js)) | Each guide has an owner, a review date and a product version, and every link resolves |

## Add a course or a person

1. Add a row to `sample-training-records.csv`, or point `--file` at your own export.
2. Run `npm run audit` and follow the [guide](training-compliance-audit.md).

[← Back to the playbook overview](../../README.md)

*This page was drafted with an AI assistant and corrected by hand. Tasklane is imaginary, and every example is mock.*
