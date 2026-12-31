# Technical Notes: The Hub Page

How the page in `docs/` is built, checked and kept in step with the guides. For what the playbook is for, see the [README](README.md).

## What Is In `docs/`

| File | Job |
| --- | --- |
| `index.html` | The page: portfolio header and left menu, breadcrumb, mock-data note, two tabs. No inline script or style, and a content security policy in a `<meta>` tag that allows only this site's own files |
| `catalog.json` | The guide list. Built by `scripts/build-catalog.js`, never edited by hand |
| `catalog.js` | Reads `catalog.json`, draws the table, runs the search box and the topic buttons |
| `simulator.js`, `scenarios.js` | The triage simulator and its three scenarios (the scenarios are data, with one best choice and a reason for each choice) |
| `hub.js` | The theme button, the tabs and their `#catalog` and `#simulator` links, and starting the other two |
| `assets/site.css`, `assets/fonts/` | Copied from the portfolio (see below) |
| `assets/hub.css` | The styles for this page only, written with the portfolio's colour variables |
| `assets/theme-init.js` | Applies the saved theme before the page is drawn, so there is no flash |
| `assets/VENDORED.json` | Where the copied files came from, with a hash of each |

Everything from `catalog.json` and the scenarios is put into the page with `textContent`, never as HTML.

## The Catalog And Its Check

A guide is every `.md` file under `playbook/` except folder `README.md` files and `CHANGELOG.md`. For each one `scripts/build-catalog.js` takes:

- title: the `title` line in the front matter, else the first heading
- topic: the folder name, with a readable label (for example `knowledge-base` becomes Knowledge base)
- owner, last reviewed and version: from the front matter (`applies_to: Tasklane 4.2` gives version 4.2)
- description: a `description` line in the front matter if a guide has one, else its first paragraph (skipping lists, tables, quotes and one-line stubs such as `Released 2026-11-09.`), cut to the first sentence or about 150 characters

The list is sorted newest first. `npm run catalog` rewrites `docs/catalog.json`. `npm run check` runs `node scripts/build-catalog.js --check`, which exits 1 when the file is not what the guides would build, so a new or edited guide cannot reach `main` without the catalog being rebuilt. `tests/build-catalog.test.js` covers the builder on throw-away folders and also runs the same check on the real repo.

## Copied Portfolio Files

The header, left menu, fonts and colours are the portfolio's own, copied (not linked) so the page works on its own and loads nothing from another site. `docs/assets/VENDORED.json` records the source repo and commit, the date copied and a SHA-256 of each file. `tests/vendored-assets.test.js` fails when:

- a copied file no longer matches its hash (to update on purpose, copy the files again, run `node scripts/vendor-hashes.js` and paste the new hashes), or
- the copied stylesheet no longer carries the expected colours: dark page `#0e1013`, card `#15181d`, hairline `rgba(255,255,255,.08)`, coral `#d97757`, and the light-theme coral `#b4532f`.

The same test fails if `index.html` gains an inline script, style or event handler, or loads anything from another address.

The portfolio's email box (a sum that reveals the address) is not copied. The email icon links to the portfolio home page instead.

## Browser Tests

`e2e/hub.spec.js` runs in Chromium and Firefox (`npm run test:e2e`, with `scripts/serve-docs.js` serving `docs/`). It covers the catalog (first 10, Show all, search, topic buttons, both together, the empty state, newest first, links), the tabs (clicks, arrow keys, Home and End, deep links), the simulator (progress, right and wrong answers, reasons and guide links, the keyboard, Try missed scenarios, Start again), the theme button and the saved theme, and the page shell. For both themes at 1440, 1280 and 390 pixels it checks that nothing scrolls sideways and that every control is at least 44 pixels. axe-core runs on the catalog (also filtered, expanded and empty) and on the simulator (question, right answer, wrong answer, result) in both themes at 1440 and 390 pixels. Every test also fails on a script error or on any request that leaves the page's own address or is not a plain GET, which backs the note that nothing typed is sent.

`failOnFlakyTests` is on and there are no retries. In CI the browser tests run after `npm test` and `npm run check`.

## Theme

The theme button follows the portfolio: the `theme` key in `localStorage`, the `data-theme` attribute on `<html>`, the system setting when nothing is saved. Without storage the page still works. `prefers-reduced-motion` switches transitions and animations off.
