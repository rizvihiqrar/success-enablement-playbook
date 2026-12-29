---
owner: Iqrar Rizvi
last_reviewed: 2026-12-28
applies_to: Tasklane 4.2
---

# AI Use Policy Pack

Use this to decide which AI tools your team may use, what may be typed into each one, and how the rule gets from a document to daily habit. It is written for a team lead or an enablement owner who has no legal or security background. It is a worked example on an invented company, not legal advice: have your own legal and security people read it before you adopt it.

The invented company is **Harbourlight Supplies**, a small shop with a support team and a Tasklane account. Every tool, name and date here is made up.

## Who This Is For

- A team lead who is asked "can we use an AI tool for this?" and needs one clear answer.
- An enablement owner who has to teach the rule, not only write it.
- Anyone who has pasted something into a chat window and wondered afterwards whether they should have.

## The Four Kinds Of Data

Every rule below is about the kind of data, not about the tool. Decide the kind first.

| Data class | What it is | Examples |
| --- | --- | --- |
| Public | Already on the website or in a printed flyer | Opening hours, product names, a published help article |
| Internal | Work that is not secret but not for outsiders | Meeting notes, draft plans, team schedules, unpublished articles |
| Customer | Anything that names or describes a customer | A customer name, an order, a support ticket, an email address |
| Restricted | Anything that could hurt someone if it leaked | Passwords, access tokens, card numbers, health details, anything under a contract that says keep it secret |

If a piece of text holds two kinds, treat all of it as the more sensitive kind. When you are not sure, treat it as one kind higher.

## Approved Tools

The register is [tools-register.csv](tools-register.csv). It is the one list. This table is a copy for readers, and the check fails if the two disagree.

| Tool | Use it for | Highest data class |
| --- | --- | --- |
| Harbour Assistant | Drafts and summaries inside the company workspace | Customer |
| Notewise | Meeting notes and action lists | Internal |
| DraftDesk | Wording help for public posts and web pages | Public |
| Pocket Scribe | Voice notes turned into text (trial) | Public |
| FreeGen Images | Not allowed (banned) | None |

Read the last column as a ceiling. Harbour Assistant may take Public, Internal or Customer data. It may never take Restricted data, and no tool may.

## Rules For Every Tool

1. Use the company account. A tool on a personal account may only ever see Public data.
2. Never type Restricted data into any tool. Never paste a password, a token or a card number, even to ask "is this valid?".
3. A tool on trial may only see Public data until its review says otherwise.
4. Read what the tool wrote before you use it. You are the author of anything you send, so a wrong answer is your wrong answer.
5. Do not tell a customer that a person wrote something that a tool wrote, if they ask.
6. Tell the tool owner at once if you pasted something you should not have. Reporting early is never a reason for blame.

## Roll It Out

Put the rule into daily habit in four weeks. The full list with owners is in the [rollout and training checklist](rollout-and-training-checklist.md).

| Week | What happens |
| --- | --- |
| 1 | The owner publishes the register and the four kinds of data, and names who answers questions |
| 2 | Team leads brief their teams and collect the tools people already use |
| 3 | Each approved tool gets its training session; unapproved tools are closed or moved to review |
| 4 | The owner reads the first reports of mistakes and fixes the wording of the rules |

## Train People

Training has two parts: a short session on the four kinds of data for everyone, and a short session on each tool marked as needing training in the register. After a session, each person answers three questions from the [checklist](rollout-and-training-checklist.md) without looking: which kind is this, which tools may take it, and who do I tell if I got it wrong.

## Review It

Every tool is reviewed again at least every 6 months, and a tool on trial every 3 months. A tool that is past its review date is treated as not approved until the owner reviews it.

| What | How often | Who |
| --- | --- | --- |
| Each tool in the register | Every 6 months, trial tools every 3 months | The tool owner |
| The four kinds of data and the rules | Every 6 months, and after any mistake report | The enablement owner |
| The training sessions | After each review that changes a rule | The enablement owner |

## When Something Goes Wrong

1. Stop using the tool for that task.
2. Write down what was pasted, when, and into which tool. Do not paste it again to explain.
3. Tell the tool owner the same day. They decide whether the tool's provider must be asked to delete it.
4. Add what you learned to the next review, and change a rule if the rule was unclear.
