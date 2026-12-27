# Success Enablement Playbook

Product guides kept in Git, a review task opened for the enablement owner on every customer-facing change, and a short simulator where new hires practice before real cases.

> **Tasklane** is an imaginary team to-do app with reminders and saved filters, so nothing here comes from a real company or customer.

## The Three Parts

| Part | What it shows |
| --- | --- |
| [Guides](playbook/) | Onboarding (including a customer migration and adoption playbook), release notes and troubleshooting, written as Markdown with an owner, a review date and a product version |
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

## Files

| Folder | What is in it |
| --- | --- |
| `playbook/` | Guides: onboarding, release-notes, troubleshooting, CHANGELOG.md |
| `scripts/` | `release-to-kb.js` (builds the review issue), `check-playbook.js` (the check) |
| `tests/` | Tests for both scripts and the simulator scenarios |
| `docs/` | The triage simulator (plain HTML, CSS and JavaScript) |
| `.github/` | Pull request template and the two workflows |
