[![AI Use Policy Pack: Which AI tools a team may use, and what goes in.](../../docs/assets/banner-ai-use.svg)](README.md)

# AI Use Policy Pack

A worked example of how a small team decides which AI tools it may use, what may be typed into each one, and how the rule becomes daily habit. Mock company, not legal advice.

[← Back to the playbook overview](../../README.md)

## What is in this folder

| File | What it is | What it is for |
| --- | --- | --- |
| [ai-use-policy-pack.md](ai-use-policy-pack.md) | The guide: four kinds of data, approved tools, six rules, a four-week rollout, training, review cadence and what to do when something goes wrong | A team lead or enablement owner who has to give one clear answer to "can we use an AI tool for this?" |
| [tools-register.csv](tools-register.csv) | The one list of tools: use, owner, status, highest data class, account, review dates, whether training is needed | The source of truth. The guide's table is a copy for readers |
| [rollout-and-training-checklist.md](rollout-and-training-checklist.md) | Tick-box list of rollout lines (each with a week and an owner) and training lines | Running the four weeks without leaving anything to "someone" |

The example company is **Harbourlight Supplies**. Every tool, name and date is mock.

## How it is checked

| Check | What it covers |
| --- | --- |
| `npm run ai-use` ([scripts/ai-use-check.js](../../scripts/ai-use-check.js)) | The register, the guide's table and the checklist agree. No tool takes Restricted data. A tool whose review is overdue fails. A rollout line with no owner fails. A tool that needs training but has no line fails |
| [tests/ai-use.test.js](../../tests/ai-use.test.js) | The real pack is clean, the guide's sections are in order, and each deliberate break (for example a tool that may take Restricted data) is caught |
| `npm run check` and the [Check Playbook](../../.github/workflows/check-playbook.yml) workflow | Run the AI use check with the other playbook checks on every pull request and push to main |
| [CHANGELOG.md](../CHANGELOG.md) | Lists the pack, and the playbook check fails if the links in these pages break |

## Add or change a tool

1. Add a row to `tools-register.csv`. A new tool starts as `trial` and may take Public data only until its first review.
2. Update the table in `ai-use-policy-pack.md` to match the register, writing `(trial)` or `(banned)` in the use cell when that is the status. The check fails if the two disagree.
3. If the tool needs training (`training` is `yes`), add its line to the training part of the checklist.
4. Set `last_reviewed` and `review_by` (6 months out, 3 for a trial) and update the review date in the guide's front matter.
5. Run `npm run check`.

[← Back to the playbook overview](../../README.md)

*This page was drafted with an AI assistant and corrected by hand.*
