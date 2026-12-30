[![Support Knowledge Base: Eight help articles, a lookup and offline search.](../../docs/assets/banner-knowledge-base.svg)](README.md)

# Support Knowledge Base

Eight help-centre articles for **Tasklane** (a mock to-do app), a lookup from the words on a customer's screen to the right article, and an offline search page.

[← Back to the playbook overview](../../README.md)

## What is in this folder

| File | What it is | What it is for |
| --- | --- | --- |
| [article-template.md](article-template.md) | The blank article: front matter and five sections | Copy it to start a new article |
| [kb-101-cannot-sign-in.md](kb-101-cannot-sign-in.md) | Cannot Sign In With My Email And Password | Sign-in problems |
| [kb-102-account-locked.md](kb-102-account-locked.md) | Locked Out After Too Many Tries | Sign-in problems |
| [kb-103-reset-email-missing.md](kb-103-reset-email-missing.md) | Reset Email Did Not Arrive | Sign-in problems |
| [kb-104-reminder-time-off.md](kb-104-reminder-time-off.md) | Reminder Comes At The Wrong Hour | Reminders |
| [kb-105-reminder-not-sent.md](kb-105-reminder-not-sent.md) | Reminder Never Arrived | Reminders |
| [kb-106-filter-not-found.md](kb-106-filter-not-found.md) | Saved Filter Not Found | Saved filters |
| [kb-107-filter-limit.md](kb-107-filter-limit.md) | You Have Reached 50 Saved Filters | Saved filters |
| [kb-108-company-sign-in.md](kb-108-company-sign-in.md) | Team Account: Use The Company Sign-in Page | Sign-in problems |
| [error-lookup.csv](error-lookup.csv) | One row per error text or code, with a plain meaning and the article that fixes it (columns `error`, `meaning`, `article`) | Go from what the customer sees to the article |
| [search.html](search.html) | The search page, built from the articles and the lookup | Search by words or by error text, with no server |
| [images/](images/) | Three SVG pictures: `forgot-password.svg`, `time-zone.svg`, `filter-limit.svg` | Screens marked up in kb-101, kb-104 and kb-107, each with alt text |

Every article has front matter (title, product area, last reviewed, owner, applies to) and five sections: Symptom, Cause, Fix, If That Does Not Work and Related Articles.

## Open the search page

It is one self-contained file, so no server or install is needed. Double-click `search.html`, or from the repository root:

```
start playbook/knowledge-base/search.html     # Windows
open playbook/knowledge-base/search.html      # macOS
xdg-open playbook/knowledge-base/search.html  # Linux
```

Do not edit it by hand: run `npm run kb:build` and it is rebuilt from the articles.

## How it is checked

| Check | What it covers |
| --- | --- |
| `npm run kb` ([scripts/kb-check.js](../../scripts/kb-check.js)) | Missing sections or front matter, broken links, images with no alt text, review dates older than 90 days, lookup rows naming no article, articles in no lookup row. Only files named `kb-*.md` are articles, so this README and the template are left alone |
| `npm run kb:build` and `node scripts/build-kb-search.js --check` ([scripts/build-kb-search.js](../../scripts/build-kb-search.js)) | Rebuilds the search page, and fails if the checked-in page is not what the articles would build |
| [tests/kb-check.test.js](../../tests/kb-check.test.js), [tests/kb-search.test.js](../../tests/kb-search.test.js) | The check against nine built-in mistakes, and the search page (offline, light and dark, escaped text) |
| `npm run check` and the [Check Playbook](../../.github/workflows/check-playbook.yml) workflow | Runs all of the above, plus the playbook check, on every pull request and push to main |

## Add a new article

1. Copy `article-template.md` to `kb-109-short-name.md`. The file name without `.md` is the article id, so use the next number.
2. Fill in the front matter and all five sections. Quote the customer's words and the exact screen text. Never ask for a password.
3. Add a row to `error-lookup.csv` for each error text or code the customer might quote.
4. If you add a picture, put it in `images/` and give it alt text.
5. Run `npm run kb:build`, then `npm run check`. Commit the rebuilt `search.html` with the article.

[← Back to the playbook overview](../../README.md)

*This page was drafted with an AI assistant and corrected by hand. Tasklane and every name in these articles are imaginary.*
