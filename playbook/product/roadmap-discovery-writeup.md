---
owner: Iqrar Rizvi
last_reviewed: 2026-12-30
applies_to: Tasklane 4.2
---

# Roadmap And Discovery Write-Up

## Overview

A discovery write-up turns customer conversations into a short, ranked roadmap that a manager can read in five minutes. It answers four questions: what did we hear, how often, what should we build first, and what are we choosing not to do. This guide gives the structure, a simple scoring method (RICE), and a full worked example on mock data for the imaginary Tasklane app.

Drafted with an AI assistant and corrected by hand. Every number below is mock and illustrative.

## The Structure

Use these five headings, in this order.

1. **What We Heard**: the problems, in customer words, with a count.
2. **Who Is Affected**: which customers and how many.
3. **Options**: two or three ways to respond, including doing nothing.
4. **Recommendation**: the one chosen, with the score and the reason.
5. **Not Now**: what was left out and what would change that.

Keep it to one page. Link the source notes instead of pasting them. Compare it with the [Discovery Call Guide](../onboarding/discovery-call-guide.md), which is where the notes come from.

## Scoring With RICE

RICE gives each idea a number so the order can be discussed instead of argued.

| Letter | Meaning | How to estimate |
| --- | --- | --- |
| Reach | Customers affected in one quarter | Count from the notes |
| Impact | Effect on each one | 3 large, 2 medium, 1 small, 0.5 minimal |
| Confidence | How sure you are | 100%, 80% or 50% |
| Effort | Person-weeks to build | Ask the engineers for a range, use the middle |

Score = Reach x Impact x Confidence / Effort. Write the inputs next to the score so anyone can change one and see the order move.

## Worked Example (Mock Data)

Nine discovery calls with Tasklane teams (mock) gave these requests.

### What We Heard

| Request | Calls that raised it | Customer words |
| --- | --- | --- |
| Share a saved filter with a teammate | 6 of 9 | "I rebuild the same view for everyone." |
| Reminder by chat message | 4 of 9 | "Email gets buried." |
| Recurring tasks | 3 of 9 | "Every Monday I retype the same list." |
| Dark mode | 1 of 9 | "Nice to have." |

### Who Is Affected

Of 120 customer teams (mock), the 9 calls are a sample. Scaling the share to the base gives the Reach column below.

### Scores

| Idea | Reach | Impact | Confidence | Effort (weeks) | Score |
| --- | --- | --- | --- | --- | --- |
| Share saved filters | 80 | 2 | 80% | 3 | 42.7 |
| Chat reminders | 53 | 2 | 50% | 5 | 10.6 |
| Recurring tasks | 40 | 3 | 80% | 6 | 16.0 |
| Dark mode | 13 | 0.5 | 100% | 2 | 3.3 |

### Options For The Top Idea

- A: share a filter by link, read only (about 3 weeks).
- B: share with edit rights (about 6 weeks).
- C: do nothing and publish a how-to for copying filters.

### Recommendation

Build option A first: it solves the most-repeated request at half the effort of B. Release notes follow the usual [release workflow](../release-notes/2026-11-saved-filters.md) pattern.

### Not Now

Chat reminders wait for a second round of calls: the confidence is only 50% because two customers wanted a different chat tool. Dark mode is parked. Recurring tasks already score second (16.0), but they take 6 weeks and rank below saved filters (42.7), so they are the next build after it. If three more calls raise them, the Reach and the score rise and the order is checked again.

## Checklist

- [ ] Each request has a call count, not just a quote.
- [ ] Every score shows its four inputs.
- [ ] One option is "do nothing".
- [ ] "Not Now" says what would change the answer.
