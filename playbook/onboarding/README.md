[![Onboarding: A 30-day ramp, a first call and a safe import.](../../docs/assets/banner-onboarding.svg)](README.md)

# Onboarding

How a new customer team member gets up to speed in 30 days, how a first call with a customer goes, how a customer moves into Tasklane, and a hands-on lesson on loading a file without breaking anything.

[← Back to the playbook overview](../../README.md)

## What is in this folder

| File | What it is | What it is for |
| --- | --- | --- |
| [30-day-ramp.md](30-day-ramp.md) | A four-week plan for a new support or success team member, with how to tell it worked | The new hire and their manager |
| [discovery-call-guide.md](discovery-call-guide.md) | What to do before, during and after a first call with a new customer team | Learning how the customer works today before the first week |
| [customer-migration-playbook.md](customer-migration-playbook.md) | Roles, timeline, data move, training, go-live day and adoption signals for a customer moving in (example customer: a mock dental group) | Making a move that nobody has to redo |
| [safe-import/](safe-import/) | The first safe import lesson (see below) | A practice run before a real import |

### The safe-import lesson

| File | What it is |
| --- | --- |
| [first-safe-import.md](safe-import/first-safe-import.md) | The lesson: back up, check against the column list, dry run, count before, real run, count after, when it goes wrong |
| [column-list.md](safe-import/column-list.md) | The rule book for the stock receipts upload |
| [stock-receipts.spec.yaml](safe-import/stock-receipts.spec.yaml) and [shelves.csv](safe-import/shelves.csv) | The same rules for the optional file checker, and the shelf codes |
| `practice-files/` | Three CSV files with built-in mistakes to find |
| [answer-key.md](safe-import/answer-key.md) | The built-in mistakes and their fixes. Open it after trying |
| `clean/` | The same three files with the mistakes fixed |
| [quiz.md](safe-import/quiz.md) | Questions to finish with |

## How it is checked

| Check | What it covers |
| --- | --- |
| `npm run check` ([scripts/check-playbook.js](../../scripts/check-playbook.js)) | Every guide here has an owner, a review date and a product version, and every link resolves |
| [tests/migration-playbook.test.js](../../tests/migration-playbook.test.js) | The migration playbook has its sections in order, the timeline covers the days the adoption signals are checked, and every role says what it owns |
| [tests/safe-import.test.js](../../tests/safe-import.test.js) | The answer key matches the practice files row by row, the rules find exactly the built-in mistakes, and each clean copy passes |
| `npm run claims` and `npm run omitted` | Report sentences repeated across pages and steps a guide leaves out (information only; they never fail the build) |
| [Check Playbook](../../.github/workflows/check-playbook.yml) workflow | Runs the tests and the checks on every pull request and push to main |

## Add a new guide

1. Create `your-guide.md` here, starting with the front matter: `owner`, `last_reviewed` (a date such as `2026-12-29`) and `applies_to` (such as `Tasklane 4.2`).
2. Write it for one reader and one goal, and link to the other guides that help.
3. Link it from a related guide so people can find it.
4. Add a line to [the changelog](../CHANGELOG.md).
5. Run `npm test` and `npm run check`.

[← Back to the playbook overview](../../README.md)

*This page was drafted with an AI assistant and corrected by hand. The company, customer and products in these guides are imaginary.*
