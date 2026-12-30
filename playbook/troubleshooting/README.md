[![Troubleshooting: Step-by-step checks, in order, with a way out.](../../docs/assets/banner-troubleshooting.svg)](README.md)

# Troubleshooting

Step-by-step guides for the support team: what to check, in what order, and what to tell the customer. Each one ends with what to do when nothing fixes it.

[← Back to the playbook overview](../../README.md)

## What is in this folder

| File | What it is | What it is for |
| --- | --- | --- |
| [cannot-sign-in.md](cannot-sign-in.md) | Checks in order for a customer who cannot sign in or did not get the reset email | Sign-in cases. The matching customer-facing articles are kb-101 to kb-103 and kb-108 in the [knowledge base](../knowledge-base/) |
| [reminders-not-arriving.md](reminders-not-arriving.md) | Checks in order for a reminder that did not arrive or came at the wrong time | Reminder cases (kb-104 and kb-105) |
| [web-troubleshooting-for-support.md](web-troubleshooting-for-support.md) | How to open the browser's tools, read what each tab tells you, work three cases and copy the right six things into a bug report | When the page is broken and the two guides above do not explain it |

The first two follow the same pattern: Check In This Order, If Nothing Fixes It, What To Tell The Customer.

## How it is checked

| Check | What it covers |
| --- | --- |
| `npm run check` ([scripts/check-playbook.js](../../scripts/check-playbook.js)) | Each guide has an owner, a review date and a product version, and every link resolves |
| [tests/web-troubleshooting.test.js](../../tests/web-troubleshooting.test.js) | The web guide has its sections in order and three cases, each case says what was seen and what to copy, the bug report table asks for six things, the guide says never to paste a cookie, token or password, and it is linked from the reminders guide and the changelog |
| [tests/scenarios.test.js](../../tests/scenarios.test.js) | Every [triage simulator](https://rizvihiqrar.github.io/success-enablement-playbook/) scenario points to a guide that exists in the playbook |
| `npm run omitted` ([scripts/omitted-steps.js](../../scripts/omitted-steps.js)) | Reports a guide that promises an outcome and leaves out a step, such as the sign-in guide's missing "do not guess a cause" (information only) |
| [Check Playbook](../../.github/workflows/check-playbook.yml) workflow | Runs the tests and the checks on every pull request and push to main |

## Add a new guide

1. Create `your-problem.md` here with front matter: `owner`, `last_reviewed` and `applies_to`.
2. Use the same three sections: Check In This Order, If Nothing Fixes It, What To Tell The Customer. Put the cheapest check first.
3. Link it from the guides that lead to it, and from the matching knowledge base article if there is one.
4. Add a line to [the changelog](../CHANGELOG.md), then run `npm test` and `npm run check`.

[← Back to the playbook overview](../../README.md)

*This page was drafted with an AI assistant and corrected by hand. Tasklane is imaginary.*
