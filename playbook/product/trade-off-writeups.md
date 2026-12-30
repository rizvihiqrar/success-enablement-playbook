---
owner: Iqrar Rizvi
last_reviewed: 2026-12-30
applies_to: Tasklane 4.2
---

# System-Design Trade-Off Write-Ups

## Overview

When a team picks one design over another, the reason is usually lost within a few months. A trade-off write-up keeps it: one page that names the choice, the options, what each costs, and what would make you revisit it. This guide gives a short template and two worked examples on mock data for the imaginary Tasklane app, written so a non-engineer can follow them.

Drafted with an AI assistant and corrected by hand. All details are mock and illustrative.

## The Template

| Heading | Question it answers |
| --- | --- |
| Decision | What are we choosing, in one sentence? |
| Context | What problem forces the choice now? |
| Options | At least two real alternatives, including the simplest one |
| Criteria | What matters, ranked (for example cost, speed, risk) |
| Comparison | A small table scoring each option against the criteria |
| Choice | The option picked and the main reason |
| Risks And Revisit | What could go wrong, and the signal that means "look again" |

Rules: name a cost for the option you chose, write numbers where you have them, and give the write-up a date and an owner so it can be reviewed like any other guide.

## Worked Example 1: Reminders Delivery (Mock Data)

**Decision**: How does Tasklane send reminders?

**Context**: Reminders must arrive within one minute of the due time. About 5,000 reminders are due in the busiest hour (mock).

| Option | Speed | Cost | Risk | Notes |
| --- | --- | --- | --- | --- |
| A. Check every minute, send what is due | 1 minute at worst | Low | A slow check delays all reminders | Simplest |
| B. A timer per reminder | Exact | Medium | Timers are lost on restart | Needs a recovery step |
| C. A queue with a delay | Seconds | Higher | New part to run and watch | Scales best |

**Choice**: A. It meets the one-minute goal at the lowest cost, and the team can read it in an afternoon.

**Risks And Revisit**: If the busiest hour passes 20,000 reminders, or a check takes longer than 30 seconds, move to C.

## Worked Example 2: Saved Filter Limit (Mock Data)

**Decision**: How many saved filters can one person keep?

| Option | Support effect | Product effect |
| --- | --- | --- |
| No limit | Fewer "limit reached" cases | Long lists nobody can scan |
| 50 filters | A few cases a month, one KB article | Most people use under 15 |
| 10 filters | Many cases | Frustrates heavy users |

**Choice**: 50. The error message names the limit and links the [knowledge base article](../knowledge-base/kb-107-filter-limit.md).

**Risks And Revisit**: If more than 5% of users reach 50, raise it or add folders.

## Reading A Trade-Off As A Support Person

- Look at "Risks And Revisit". It tells you what customers may report first.
- Check that the chosen option has a stated cost. A write-up with no cost is a sales pitch.
- Use the criteria order to explain a decision to a customer in one sentence.

## Checklist

- [ ] Two or more options, one of them the simplest.
- [ ] Criteria ranked before the comparison.
- [ ] A named cost for the chosen option.
- [ ] A revisit signal with a number.
