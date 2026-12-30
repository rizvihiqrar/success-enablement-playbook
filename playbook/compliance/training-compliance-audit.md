---
owner: Iqrar Rizvi
last_reviewed: 2026-12-30
applies_to: Tasklane 4.2
---

# Training Compliance Audit

## Overview

A training compliance audit answers one question: who has not done the training they are required to do, and whose training has run out? This guide shows how to keep a simple records file, run a check on it, and follow up. The [audit checklist](training-audit-checklist.md) is the one-page version to print. The example data is mock and illustrative, for the imaginary Tasklane enablement team.

Drafted with an AI assistant and corrected by hand. It does not replace the rules of any real employer or regulator: check those first.

## The Records File

One row per person per course, in [sample-training-records.csv](sample-training-records.csv):

| Column | Meaning |
| --- | --- |
| person | Who must do the course |
| course | The course name, written the same way every time |
| required_by | The date it had to be finished (YYYY-MM-DD) |
| completed | The date it was finished, or empty |
| valid_months | How long a completion counts, or empty if it never expires |

Keep one source of truth. If records live in a learning system, export them to this shape rather than typing them twice.

## Run The Check

```
node scripts/training-audit.js --as-of 2026-12-31
```

`--as-of` is required, so the same file and date always give the same report. Use `--file` for your own records, `--soon 30` to change the "expiring soon" window, and `--strict` to exit with an error when anything is found. Bad input exits with code 2. The check never edits the file.

## What The Report Means

| Finding | Meaning | First action |
| --- | --- | --- |
| Overdue | Required by a past date and not done | Ask the person and their lead for a date this week |
| Expired | Done, but the completion ran out | Book the refresher |
| Expiring Soon | Runs out within the window | Book it before the date |
| Unreadable | A date or number the check cannot read | Fix the row, then run again |

## Worked Example (Mock Data)

Running the check on the sample file as of 2026-12-31 reads 8 records and finds 4 things, one of each kind:

- Overdue: Marco Sample, Safe Import Lesson, required by 2026-09-30, 92 days ago.
- Expired: Marco Sample, Data Privacy Basics, done 2025-11-02, expired 2026-11-02.
- Expiring Soon: Lena Mock, Data Privacy Basics, expires 2027-01-15.
- Unreadable: Sam Illustrative, Workplace Safety, the completion date is not a real date.

The follow-up for Marco is two bookings and a note to his lead. The follow-up for Sam is a data fix, not a training problem. Telling those apart is the point of the report.

## Follow-Up Rules

1. Send each person one message listing everything they owe, not one per course.
2. Copy the lead on anything overdue by more than 30 days.
3. Keep the report. Next month, compare it with this one to see what closed.
4. When a row is wrong, fix the source, not just the file.

## Limits

- It reads dates and months only. It does not check that the course content was right.
- A person who has left must be removed from the file by hand.
- The records file is split on commas, so a name or course with a comma in it (even in quotes) is reported as Unreadable. Write the name without the comma.
- Months are counted on the calendar: a completion on 31 January valid for one month ends on 28 February.
