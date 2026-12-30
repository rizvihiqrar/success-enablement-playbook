# Changelog

Every release note in `release-notes/` must be listed here with the date and the guides it changed. The playbook check fails if one is missing.

## 2026-12-30: Leadership, product, project and compliance guides

- New: [team lead and escalation coaching](leadership/escalation-coaching.md), [roadmap and discovery write-up](product/roadmap-discovery-writeup.md) and [system-design trade-off write-ups](product/trade-off-writeups.md)
- New: a statement of work pack: [template](projects/statement-of-work-template.md), [change request template](projects/change-request-template.md) and a [filled mock example](projects/example-statement-of-work.md)
- New: [training compliance audit](compliance/training-compliance-audit.md) with a [checklist](compliance/training-audit-checklist.md), sample records and a script check run by `npm run audit`

## 2026-12-28: AI use policy pack

- New guide: [AI use policy pack](ai-use/ai-use-policy-pack.md) with a [tool register](ai-use/tools-register.csv), the four kinds of data, rules for every tool, a four-week rollout, training and a review cadence, and a [rollout and training checklist](ai-use/rollout-and-training-checklist.md)
- New: an AI use check that keeps the register, the guide's table and the checklist in step, and fails a tool whose review is overdue, run by `npm run check`
- Updated: [web troubleshooting for support engineers](troubleshooting/web-troubleshooting-for-support.md) points to it

## 2026-12-28: Support knowledge base starter

- New: a [knowledge base](knowledge-base/article-template.md) with an article template, 8 example articles, an error-to-fix lookup and an offline search page
- New: a knowledge base check (missing sections, links, image alt text, stale review dates) and a test that the search page is current, both run by `npm run check`

## 2026-12-28: Your first safe import

- New guide: [your first safe import](onboarding/safe-import/first-safe-import.md), with a [column list](onboarding/safe-import/column-list.md), three practice files with built-in mistakes, an [answer key](onboarding/safe-import/answer-key.md) and a [quiz](onboarding/safe-import/quiz.md)
- Updated: [customer migration playbook](onboarding/customer-migration-playbook.md) points to it

## 2026-12-27: Web troubleshooting for support engineers

- New guide: [web troubleshooting for support engineers](troubleshooting/web-troubleshooting-for-support.md)
- Updated: [reminders not arriving](troubleshooting/reminders-not-arriving.md) points to it

## 2026-12-27: Customer migration and adoption playbook

- New guide: [customer migration and adoption playbook](onboarding/customer-migration-playbook.md)
- Updated: [discovery call guide](onboarding/discovery-call-guide.md) points to it

## 2026-11-12: Release 4.2, Saved Filters

- Release note: [2026-11-saved-filters.md](release-notes/2026-11-saved-filters.md)
- Updated: [30-day ramp](onboarding/30-day-ramp.md), [discovery call guide](onboarding/discovery-call-guide.md)

## 2026-10-14: Release 4.1, Reminder Snooze

- Release note: [2026-10-reminder-snooze.md](release-notes/2026-10-reminder-snooze.md)
- Updated: [reminders not arriving](troubleshooting/reminders-not-arriving.md)
