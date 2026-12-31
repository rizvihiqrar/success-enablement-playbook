# Success Enablement Playbook

Product guides kept in Git, a review task opened for the enablement owner on every customer-facing change, and a hub page with a searchable guide catalog and a short simulator where new hires practice before real cases.

> **Tasklane** is an imaginary team to-do app with reminders and saved filters, so nothing here comes from a real company or customer.

## The Four Parts

| Part | What it shows |
| --- | --- |
| [Guides](playbook/) | Onboarding (including a customer migration and adoption playbook and a [first safe import lesson](playbook/onboarding/safe-import/first-safe-import.md) with practice files), a [support knowledge base](playbook/knowledge-base/) with a [search page](playbook/knowledge-base/search.html), an [AI use policy pack](playbook/ai-use/ai-use-policy-pack.md) with a tool register, a rollout and training checklist and a check that fails an overdue review, release notes and troubleshooting, plus [team lead and escalation coaching](playbook/leadership/escalation-coaching.md), [roadmap and trade-off write-ups](playbook/product/), a [statement of work and change request pack](playbook/projects/) and a [training compliance audit](playbook/compliance/), written as Markdown with an owner, a review date and a product version |
| [Release workflow](.github/workflows/release-to-kb.yml) | A merged pull request labelled `customer-facing` opens a review issue with a draft summary and a checklist |
| [Guide catalog](https://rizvihiqrar.github.io/success-enablement-playbook/#catalog) | Every guide in one searchable list, with topic, owner, last reviewed date and version, built from the files so none is forgotten |
| [Triage simulator](https://rizvihiqrar.github.io/success-enablement-playbook/#simulator) | Three practice scenarios: pick the right next step, read why, then review your result and replay the ones you missed |

## Folders

Each playbook folder has its own README with what is in it, how it is checked and how to add to it.

| Folder | What it holds |
| --- | --- |
| [onboarding](playbook/onboarding/README.md) | 30-day ramp, discovery call guide, migration playbook and the safe import lesson |
| [knowledge-base](playbook/knowledge-base/README.md) | Article template, 8 articles, error lookup, offline search page |
| [ai-use](playbook/ai-use/README.md) | AI use policy pack, tool register and rollout checklist |
| [leadership](playbook/leadership/README.md) | Team lead and escalation coaching |
| [product](playbook/product/README.md) | Roadmap and discovery write-up, system-design trade-off write-ups |
| [projects](playbook/projects/README.md) | Statement of work and change request templates with a filled mock example |
| [compliance](playbook/compliance/README.md) | Training compliance audit, checklist, sample records and a check |
| [release-notes](playbook/release-notes/README.md) | One note per customer-facing release |
| [troubleshooting](playbook/troubleshooting/README.md) | Sign-in, reminders and web troubleshooting guides |

## How It Works

1. A product change is described in a pull request, using the [template](.github/PULL_REQUEST_TEMPLATE.md): what changed, why it matters, and what to tell customers.
2. When it is merged with the `customer-facing` label, the workflow turns those three sections into a review issue for the enablement owner. Nothing publishes by itself: a person checks the draft, updates the guides and closes the issue.
3. The guide changes go through their own pull request. The [playbook check](scripts/check-playbook.js) fails the build if a guide has no owner, review date or version, if a link is broken, or if a release note is missing from the [changelog](playbook/CHANGELOG.md).
4. The [catalog](docs/catalog.json) is rebuilt from the guides with `npm run catalog`, and the check fails if it is out of date, so a new guide cannot be left off the hub page.
5. New hires practice the common problems in the simulator before their first cases.

An AI assistant can write a first draft of a guide from rough notes, which I then correct by hand. It is not part of the automation, because every draft needs a person to check it first.

## Run It

```
npm test
npm run check
```

The checks need no packages, only Node 20 or newer. The hub is a plain web page: [open it live](https://rizvihiqrar.github.io/success-enablement-playbook/). To run it on your own computer, run `npm run serve` and open http://127.0.0.1:4180/ (the catalog is read from `docs/catalog.json`, so opening `docs/index.html` as a file does not show it). The browser tests need `npm ci` and `npx playwright install chromium firefox`, then `npm run test:e2e`. How the hub is built is in [TECHNICAL.md](TECHNICAL.md).

## The Hub Page

The page in `docs/` has two views, chosen with tabs (and the links `#catalog` and `#simulator`):

- **Guide Catalog:** every guide with title, topic, owner, last reviewed, version and a one-line description. The search box and the topic buttons both filter, a line says how many guides are shown, and the first 10 show until you choose Show all. Each guide links to its file on GitHub.
- **Triage Simulator:** three scenarios with progress, a clear marker for your answer and the best answer, the reason and a link to the guide. Your Result shows a score, a review of each scenario, **Try missed scenarios** and **Start again**.

The header and the left menu copy the look of [my portfolio](https://iqrar-rizvi.github.io/) (its stylesheet and fonts are copied into `docs/assets/`, with a test that fails if they drift). Everything on the page is mock data: Tasklane is imaginary, nothing you type is sent or saved, and no data is uploaded.

## Repeated Claims Check

Guides drift apart when the same claim is copied to several pages and only one copy is updated. This check reads every guide in `playbook/` and lists two things: sentences that appear word for word on more than one page, and drifted copies, where one page adds a condition that another page leaves out.

```
npm run claims
```

For example (illustrative), one page says "Reset links stop working after 24 hours." and another says "Reset links stop working." The report names both pages and shows that the first one adds "after 24 hours".

The check is read-only: it never changes a guide. `npm run check` prints the report as information and never fails because of it. `npm run claims:strict` exits with an error when there is at least one drifted claim, for anyone who wants it to fail.

Limits:

- Sentences are compared after capitals, punctuation and extra spaces are ignored, so only the same words in the same order match.
- A drifted copy must add a word from a fixed list of condition words (if, unless, only, after, before, when, within and similar), at most 8 extra words.
- It reads up to 40 pages and 1,200 sentences, and 60,000 characters per page.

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

The result on the 31 pages today (8 guides, the 4 pages of the safe import lesson, the 8 knowledge base articles and their template, the 2 AI use pages, and the 8 leadership, product, project and compliance pages), with 5 claims: 1 step is left out on 1 page. The sign-in guide ("If Nothing Fixes It") says to pass the case to the support team but, unlike the reminders guide, does not say not to guess a cause. The other claims (reminders at the wrong time, saved filters being private, the locked account, a first import) are fully covered, some by a link to another guide.

The check is read-only: it never changes a guide. `npm run check` prints the report as information and never fails because of it. `npm run omitted:strict` exits with an error when at least one step is left out, when a limit cut the reading short, or when nothing could be checked (an empty or mistyped claims file).

Limits:

- It reads up to 40 pages and 60,000 characters per page, 20 claims, and 10 steps per claim; a phrase is cut at 200 characters.
- All the words of a phrase must be on one line of the page. A table row counts as one line.
- A link counts for one hop only, and a page linking to itself covers nothing.
- The changelog is not read, because it lists changes, not steps.

## Support Knowledge Base

A starter for a help centre: an [article template](playbook/knowledge-base/article-template.md), 8 example articles for Tasklane, an [error-to-fix lookup](playbook/knowledge-base/error-lookup.csv) so a support person can go from the words on a customer's screen to the article, and a [search page](playbook/knowledge-base/search.html) that works offline (open the file in a browser).

Each article has a title, product area, last reviewed date and owner, then five sections: Symptom, Cause, Fix, If That Does Not Work and Related Articles. To add one, copy the template, give it the next id (`kb-109-short-name.md`; the file name is the id), add a row to `error-lookup.csv` and run:

```
npm run kb
npm run kb:build
```

`npm run kb` is the knowledge base check. It finds an article with a missing section or front matter field, a broken link or a link to an article that is not there, an image with no alt text, a last reviewed date older than 90 days or after the check date, a lookup row that names no article, and an article that is in no lookup row. It exits 0 when clean, 1 when it finds problems and 2 when its input is bad. `--as-of` is required and takes a date such as `2026-12-28`, or the word `today`. The clock is read only when you write `today`, which is what `npm run check` and `npm run kb` use, so a review that is more than 90 days old fails the build. The tests use fixed dates. `--max-age` changes the 90 days and `--root` points it at another folder. Only files named `kb-*.md` are articles, so a README or the template in the folder is left alone.

`npm run kb:build` rebuilds the search page from the articles, and prints a warning on stderr for each lookup row it has to leave out (a row naming an article that is not there). `npm run check` runs the knowledge base check and fails if the checked-in page is not what the articles would build, so the page cannot drift. Nine built-in mistakes, one of each kind, are in `tests/fixtures/kb-bad/` with an answer list, and the tests make sure the check finds those and nothing else.

Limits of the link reader: it finds links written like `[text](file.md)` and images like `![alt](file.svg)` on one line. A link with a space or a bracket in its target, an image inside a link (`[![alt](a.svg)](b.md)`), and a link split over two lines are not supported. Web and mail links are not followed, and links inside code are ignored.

## Leadership, Product, Project And Compliance Guides

Five more guides, each with an Overview first and a worked example on mock data:

| Guide | What it gives you |
| --- | --- |
| [Team Lead And Escalation Coaching](playbook/leadership/escalation-coaching.md) | When to escalate, a four-line escalation note and a weekly 20-minute coaching conversation (GROW) |
| [Roadmap And Discovery Write-Up](playbook/product/roadmap-discovery-writeup.md) | A one-page structure and RICE scoring, worked on nine mock discovery calls |
| [System-Design Trade-Off Write-Ups](playbook/product/trade-off-writeups.md) | A template and two worked examples that keep the reason for a design choice |
| [Statement Of Work Pack](playbook/projects/statement-of-work-template.md) | A statement of work template, a [change request](playbook/projects/change-request-template.md) template and a [filled mock example](playbook/projects/example-statement-of-work.md) |
| [Training Compliance Audit](playbook/compliance/training-compliance-audit.md) | A guide, a [printable checklist](playbook/compliance/training-audit-checklist.md) and a script check on a records file |

### Training Audit Check

```
npm run audit
```

Reads [sample-training-records.csv](playbook/compliance/sample-training-records.csv) (person, course, required by, completed, valid months) and lists what is Overdue, Expired, Expiring Soon (within 30 days by default) or Unreadable. `--as-of` is required (a date, or `today`), so the same file and date give the same report; `--file` points to other records, `--soon` changes the window and `--strict` exits 1 when anything is found. Bad input exits 2. It never changes the file. `npm run check` prints the report as of 2026-12-31 for information. The tests (`tests/training-audit.test.js`) cover each finding, the calendar rule for months, the exit codes and the sample file. A second test file (`tests/batch1-guides.test.js`) fails the build if one of the eight pages above loses its Overview, its AI-draft note or its mock wording, is missing from this README or the changelog, or if the page count above goes stale.

## Files

| Folder | What is in it |
| --- | --- |
| `playbook/` | Guides: leadership, product, projects (statement of work pack), compliance (training audit, checklist, sample records), onboarding (with `safe-import/`: lesson, column list, practice files, answer key, quiz), knowledge-base (template, 8 articles, error lookup, search page, images), ai-use (policy pack, tool register, rollout and training checklist), release-notes, troubleshooting, CHANGELOG.md |
| `scripts/` | `release-to-kb.js` (builds the review issue), `check-playbook.js` (the check), `omitted-steps.claims.txt` (the claims the omitted steps check reads) |
| `scripts/training-audit.js`, `tests/training-audit.test.js`, `tests/batch1-guides.test.js` | The training audit check, the guide structure checks and their tests |
| `scripts/repeated-claims.js`, `tests/repeated-claims.test.js` | The repeated claims check and its tests, with saved cases in `tests/fixtures/` |
| `scripts/omitted-steps.js`, `tests/omitted-steps.test.js` | The omitted steps check and its tests, with saved cases in `tests/fixtures/` |
| `scripts/kb-check.js`, `scripts/build-kb-search.js`, `tests/kb-check.test.js`, `tests/kb-search.test.js` | The knowledge base check, the search page builder and their tests, with built-in bad examples in `tests/fixtures/kb-bad/` |
| `scripts/ai-use-check.js`, `tests/ai-use.test.js` | The AI use pack check (register, guide table and checklist agree; no tool takes Restricted data; an overdue review fails) and its tests |
| `tests/` | Tests for the scripts and the simulator scenarios |
| `docs/` | The hub page: guide catalog and triage simulator (plain HTML, CSS and JavaScript), `catalog.json` (built from the guides), `assets/` (portfolio stylesheet and fonts, copied) |
| `scripts/build-catalog.js`, `tests/build-catalog.test.js` | The catalog builder with its `--check`, and its tests |
| `e2e/`, `playwright.config.mjs`, `scripts/serve-docs.js` | The browser tests (Chromium and Firefox, with axe in both themes) and the small server they use |
| `.github/` | Pull request template and the two workflows |
