# Success Enablement Playbook

Product guides kept in Git, a review task opened for the enablement owner on every customer-facing change, and a short simulator where new hires practice before real cases.

> **Tasklane** is an imaginary team to-do app with reminders and saved filters, so nothing here comes from a real company or customer.

## The Three Parts

| Part | What it shows |
| --- | --- |
| [Guides](playbook/) | Onboarding (including a customer migration and adoption playbook and a [first safe import lesson](playbook/onboarding/safe-import/first-safe-import.md) with practice files), release notes and troubleshooting, written as Markdown with an owner, a review date and a product version |
| [Release workflow](.github/workflows/release-to-kb.yml) | A merged pull request labelled `customer-facing` opens a review issue with a draft summary and a checklist |
| [Triage simulator](https://rizvihiqrar.github.io/success-enablement-playbook/) | Three practice scenarios: pick the right next step and read why |

## How It Works

1. A product change is described in a pull request, using the [template](.github/PULL_REQUEST_TEMPLATE.md): what changed, why it matters, and what to tell customers.
2. When it is merged with the `customer-facing` label, the workflow turns those three sections into a review issue for the enablement owner. Nothing publishes by itself: a person checks the draft, updates the guides and closes the issue.
3. The guide changes go through their own pull request. The [playbook check](scripts/check-playbook.js) fails the build if a guide has no owner, review date or version, if a link is broken, or if a release note is missing from the [changelog](playbook/CHANGELOG.md).
4. New hires practice the common problems in the simulator before their first cases.

An AI assistant can write a first draft of a guide from rough notes, which I then correct by hand. It is not part of the automation, because every draft needs a person to check it first.

## Run It

```
npm test
npm run check
```

No packages are needed, only Node 20 or newer. The simulator is a plain web page: [open it live](https://rizvihiqrar.github.io/success-enablement-playbook/), or open `docs/index.html`.

## Repeated Claims Check

Guides drift apart when the same claim is copied to several pages and only one copy is updated. This check reads every guide in `playbook/` and lists two things: sentences that appear word for word on more than one page, and drifted copies, where one page adds a condition that another page leaves out.

```
npm run claims
```

For example (invented), one page says "Reset links stop working after 24 hours." and another says "Reset links stop working." The report names both pages and shows that the first one adds "after 24 hours".

The check is read-only: it never changes a guide. `npm run check` prints the report as information and never fails because of it. `npm run claims:strict` exits with an error when there is at least one drifted claim, for anyone who wants it to fail.

Limits:

- Sentences are compared after capitals, punctuation and extra spaces are ignored, so only the same words in the same order match.
- A drifted copy must add a word from a fixed list of condition words (if, unless, only, after, before, when, within and similar), at most 8 extra words.
- It reads up to 30 pages and 800 sentences, and 60,000 characters per page.

## Omitted Steps Check

A guide can promise an outcome and leave out a step it needs. This check reads every guide in `playbook/` and a short claims file, and lists each page that makes a claim but does not say, or link to a page that says, every step the claim needs.

```
npm run omitted
```

The claims file is `scripts/omitted-steps.claims.txt`. A claim is a `When:` line and one or more `Needs:` lines, and nothing else (a line that is neither is ignored and reported with its line number):

```
When: nothing fixes it
Needs: pass to the support team
Needs: do not guess a cause
```

A page makes the claim when one line of it has all the words of the `When:` line. It covers a step when one of its lines has all the words of the `Needs:` line, or when it links to another guide that does (one hop, by file name such as `cannot-sign-in.md`). Small words such as "the" and "must" are ignored, and a word matches the same word with an ordinary ending (s, es, d, ed, ing, er, ers) when the shorter one has 4 or more letters (state, states; list, listing), so "user" is not "username". The report is Markdown: each claim, each page that makes it, and each step marked Covered, Covered by a link, or Missing.

The result on the 12 pages today (8 guides and the 4 pages of the safe import lesson), with 5 claims: 1 step is left out on 1 page. The sign-in guide ("If Nothing Fixes It") says to pass the case to the support team but, unlike the reminders guide, does not say not to guess a cause. The other claims (reminders at the wrong time, saved filters being private, the locked account, a first import) are fully covered, some by a link to another guide.

The check is read-only: it never changes a guide. `npm run check` prints the report as information and never fails because of it. `npm run omitted:strict` exits with an error when at least one step is left out, when a limit cut the reading short, or when nothing could be checked (an empty or mistyped claims file).

Limits:

- It reads up to 30 pages and 60,000 characters per page, 20 claims, and 10 steps per claim; a phrase is cut at 200 characters.
- All the words of a phrase must be on one line of the page. A table row counts as one line.
- A link counts for one hop only, and a page linking to itself covers nothing.
- The changelog is not read, because it lists changes, not steps.

## Files

| Folder | What is in it |
| --- | --- |
| `playbook/` | Guides: onboarding (with `safe-import/`: lesson, column list, practice files, answer key, quiz), release-notes, troubleshooting, CHANGELOG.md |
| `scripts/` | `release-to-kb.js` (builds the review issue), `check-playbook.js` (the check), `omitted-steps.claims.txt` (the claims the omitted steps check reads) |
| `scripts/repeated-claims.js`, `tests/repeated-claims.test.js` | The repeated claims check and its tests, with saved cases in `tests/fixtures/` |
| `scripts/omitted-steps.js`, `tests/omitted-steps.test.js` | The omitted steps check and its tests, with saved cases in `tests/fixtures/` |
| `tests/` | Tests for the scripts and the simulator scenarios |
| `docs/` | The triage simulator (plain HTML, CSS and JavaScript) |
| `.github/` | Pull request template and the two workflows |
