---
owner: Iqrar Rizvi
last_reviewed: 2026-12-30
applies_to: Tasklane 4.2
---

# Training Audit Checklist

## Overview

A one-page checklist for the monthly [training compliance audit](training-compliance-audit.md). Print it or copy it into the audit ticket. Drafted with an AI assistant and corrected by hand. Mock and illustrative.

## Before The Audit

- [ ] The records file has been exported from the source this week.
- [ ] People who joined or left this month are added or removed.
- [ ] Course names are spelled the same way in every row.
- [ ] I know the audit date and will pass it as `--as-of`.

## Run

- [ ] I ran `node scripts/training-audit.js --as-of <date>` and saved the report.
- [ ] The number of records matches the number of people times required courses.

## Act On The Report

- [ ] Overdue: each person and lead has a message with a date.
- [ ] Expired: refreshers are booked.
- [ ] Expiring Soon: reminders are scheduled before the expiry date.
- [ ] Unreadable: the source rows are fixed and the check is run again.

## Close

- [ ] The report is filed with the date in its name.
- [ ] I compared it with last month's report and noted what closed.
- [ ] Anything overdue by more than 30 days has been raised with the lead.
