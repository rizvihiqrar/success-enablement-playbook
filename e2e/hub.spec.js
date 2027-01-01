const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const fs = require('fs');
const path = require('path');

const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'catalog.json'), 'utf8'));
const { SCENARIOS } = require('../docs/scenarios.js');
const TOTAL = catalog.guides.length;
const PORTFOLIO = 'https://iqrar-rizvi.github.io/';

const bestIndex = (s) => s.choices.findIndex((c) => c.best);
const wrongIndex = (s) => s.choices.findIndex((c) => !c.best);

// Every test fails on a script error, a blocked resource or any request that leaves the page's own address.
test.beforeEach(async ({ page, baseURL }) => {
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.problems.push('console: ' + m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith(baseURL) && !r.url().startsWith('data:')) page.problems.push('outside request: ' + r.url()); else if (r.method() !== 'GET') page.problems.push('non-GET request: ' + r.method() + ' ' + r.url()); });
});
test.afterEach(async ({ page }) => { expect(page.problems, 'script errors or requests that left the page').toEqual([]); });

const rows = (page) => page.locator('#tb tr');

test.describe('shell', () => {
  test('header, rail, breadcrumb and the mock-data note match the portfolio', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Success Enablement Playbook/);
    await expect(page.locator('h1')).toHaveText('Success Enablement Playbook');
    const rail = page.locator('#rail a');
    await expect(rail).toHaveText(['About Me', 'Operations', 'Enablement', 'QA Automation', 'Training', 'Projects', 'Art']);
    for (const href of await rail.evaluateAll((a) => a.map((x) => x.href))) expect(href.startsWith(PORTFOLIO)).toBe(true);
    await expect(page.locator('#rail a[aria-current]')).toHaveText('Enablement');
    await expect(page.getByRole('link', { name: 'Back to portfolio' })).toHaveCount(0);
    await expect(page.locator('.pb-crumbs a')).toHaveText(['Enablement']);
    await expect(page.locator('.pb-crumbs a')).toHaveAttribute('href', PORTFOLIO + '#enablement');
    for (const name of ['LinkedIn', 'Instagram', 'X', 'GitHub']) await expect(page.locator(`header a[aria-label^="${name}"]`)).toHaveCount(1);
    await expect(page.locator('header a[aria-label^="Email"]')).toHaveAttribute('href', PORTFOLIO);
    await expect(page.locator('.pb-note')).toContainText('Tasklane is an imaginary product');
    await expect(page.locator('.pb-note')).toContainText('no data is uploaded');
  });

  test('theme button switches, labels itself, and is remembered after a reload', async ({ page }) => {
    await page.addInitScript(() => { if (!localStorage.getItem('theme')) localStorage.setItem('theme', 'dark'); });
    await page.goto('/');
    const html = page.locator('html');
    const btn = page.locator('#theme');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(btn).toHaveAttribute('aria-label', 'Switch to Light Mode');
    await expect(btn.locator('svg')).toHaveCount(1);
    await btn.click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(btn).toHaveAttribute('aria-label', 'Switch to Dark Mode');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await btn.click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
  });
});

test.describe('guide catalog', () => {
  test('lists every guide: first 10, then all with Show all', async ({ page }) => {
    await page.goto('/');
    expect(TOTAL).toBeGreaterThan(10);
    await expect(page.locator('#n-catalog')).toHaveText(String(TOTAL));
    await expect(rows(page)).toHaveCount(10);
    await expect(page.locator('#cnt')).toHaveText(`10 of ${TOTAL} guides`);
    const more = page.getByRole('button', { name: `Show all ${TOTAL} guides` });
    await more.click();
    await expect(rows(page)).toHaveCount(TOTAL);
    await expect(page.locator('#cnt')).toHaveText(`${TOTAL} of ${TOTAL} guides`);
    await expect(more).toBeHidden();
  });

  test('rows show title, topic, owner, date and version, newest first, each linking to its file on GitHub', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Show all/ }).click();
    const dates = await page.locator('#tb time').evaluateAll((t) => t.map((x) => x.getAttribute('datetime')));
    expect(dates).toEqual([...dates].sort().reverse());
    const first = rows(page).first();
    await expect(first.locator('.gt')).toContainText(catalog.guides[0].title);
    await expect(first.locator('.tag')).toHaveText(catalog.guides[0].topic);
    await expect(first.locator('.owner')).toHaveText(catalog.guides[0].owner);
    await expect(first.locator('td').nth(3)).toHaveText(catalog.guides[0].version);
    const links = await page.locator('#tb .gt').evaluateAll((a) => a.map((x) => x.href));
    expect(links).toEqual(catalog.guides.map((g) => g.url));
    for (const g of catalog.guides) {
      expect(g.url).toBe(`https://github.com/rizvihiqrar/success-enablement-playbook/blob/main/${g.path}`);
      expect(fs.existsSync(path.join(__dirname, '..', g.path)), `${g.path} exists`).toBe(true);
    }
  });

  test('search narrows the list as you type, across all guides, and updates the count', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('searchbox', { name: 'Search guides' }).fill('snooze');
    await expect(page.locator('#tb .gt')).toContainText(['Release 4.1: Reminder Snooze']);
    const expected = catalog.guides.filter((g) => [g.title, g.description, g.topic, g.owner, g.version].join(' ').toLowerCase().includes('snooze')).length;
    await expect(rows(page)).toHaveCount(expected);
    await expect(page.locator('#cnt')).toHaveText(`${expected} of ${TOTAL} guides`);
    await expect(page.getByRole('button', { name: /Show all/ })).toBeHidden();
    await page.getByRole('searchbox', { name: 'Search guides' }).fill('SAVED   filter');
    await expect(page.locator('#tb .gt', { hasText: 'Saved Filter Not Found' })).toBeVisible();
  });

  test('topic chips filter, say which is pressed, and combine with search', async ({ page }) => {
    await page.goto('/');
    const chips = page.locator('#chips button');
    await expect(chips).toHaveText(['All', ...catalog.topics]);
    await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');
    const chip = page.getByRole('button', { name: 'Troubleshooting', exact: true });
    await chip.click();
    const mine = catalog.guides.filter((g) => g.topic === 'Troubleshooting');
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(chips.first()).toHaveAttribute('aria-pressed', 'false');
    await expect(rows(page)).toHaveCount(mine.length);
    await expect(page.locator('#tb .tag')).toHaveText(mine.map(() => 'Troubleshooting'));
    await page.getByRole('searchbox').fill('reminders');
    await expect(rows(page)).toHaveCount(mine.filter((g) => (g.title + g.description).toLowerCase().includes('reminders')).length);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await page.getByRole('searchbox').fill('');
    await expect(rows(page)).toHaveCount(10);
  });

  test('a search with no match shows the empty state, and clearing it brings the guides back', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('searchbox').fill('zzzz-no-such-guide');
    await expect(page.locator('#empty')).toBeVisible();
    await expect(page.locator('#empty')).toContainText('No guide matches');
    await expect(page.locator('#table')).toBeHidden();
    await expect(page.locator('#cnt')).toHaveText(`0 of ${TOTAL} guides`);
    await page.getByRole('searchbox').fill('');
    await expect(page.locator('#empty')).toBeHidden();
    await expect(rows(page)).toHaveCount(10);
  });
});

test.describe('tabs', () => {
  test('the catalog is the default view and the tabs swap the panels', async ({ page }) => {
    await page.goto('/');
    const cat = page.getByRole('tab', { name: /Guide Catalog/ });
    const sim = page.getByRole('tab', { name: /Triage Simulator/ });
    await expect(cat).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#p-catalog')).toBeVisible();
    await expect(page.locator('#p-simulator')).toBeHidden();
    await sim.click();
    await expect(sim).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#p-simulator')).toBeVisible();
    await expect(page.locator('#p-catalog')).toBeHidden();
    await expect(page).toHaveURL(/#simulator$/);
    await expect(page.getByRole('tabpanel')).toHaveAccessibleName(/Triage Simulator/);
  });

  test('arrow keys, Home and End move between tabs, with one tab stop', async ({ page }) => {
    await page.goto('/');
    const cat = page.getByRole('tab', { name: /Guide Catalog/ });
    const sim = page.getByRole('tab', { name: /Triage Simulator/ });
    await cat.focus();
    await expect(sim).toHaveAttribute('tabindex', '-1');
    await page.keyboard.press('ArrowRight');
    await expect(sim).toBeFocused();
    await expect(sim).toHaveAttribute('aria-selected', 'true');
    await expect(cat).toHaveAttribute('tabindex', '-1');
    await page.keyboard.press('ArrowRight');
    await expect(cat).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(sim).toBeFocused();
    await page.keyboard.press('Home');
    await expect(cat).toBeFocused();
    await expect(page.locator('#p-catalog')).toBeVisible();
    await page.keyboard.press('End');
    await expect(sim).toBeFocused();
    await expect(page.locator('#p-simulator')).toBeVisible();
  });

  test('the Skip to Content link keeps the simulator open, and an unknown saved theme is ignored', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('theme', 'sepia'));
    await page.goto('/#simulator');
    await expect(page.locator('html')).toHaveAttribute('data-theme', /^(dark|light)$/);
    await page.locator('.ch button').first().click();
    await page.locator('a.skip').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator('#p-simulator')).toBeVisible();
    await expect(page.locator('.ch button[aria-disabled=true]').first()).toBeVisible();
  });

  test('deep links open the right view, and the back button follows', async ({ page }) => {
    await page.goto('/#simulator');
    await expect(page.locator('#p-simulator')).toBeVisible();
    await expect(page.getByRole('tab', { name: /Triage Simulator/ })).toHaveAttribute('aria-selected', 'true');
    await page.goto('/#catalog');
    await expect(page.locator('#p-catalog')).toBeVisible();
    await page.evaluate(() => { location.hash = '#simulator'; });
    await expect(page.locator('#p-simulator')).toBeVisible();
    await page.goBack();
    await expect(page.locator('#p-catalog')).toBeVisible();
  });
});

test.describe('triage simulator', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/#simulator'); });
  const choices = (page) => page.locator('.ch button');

  test('shows progress, the scenario and its choices', async ({ page }) => {
    await expect(page.locator('.prog span')).toHaveText('Scenario 1 of 3');
    await expect(page.locator('.prog i.now')).toHaveCount(1);
    await expect(page.locator('#sim h2')).toHaveText(SCENARIOS[0].title);
    await expect(page.locator('#sim .sit')).toHaveText(SCENARIOS[0].situation);
    await expect(choices(page)).toHaveCount(SCENARIOS[0].choices.length);
    await expect(page.locator('#sim .tag')).toHaveText('Troubleshooting');
    await expect(page.locator('.sim-actions .btn')).toHaveCount(0);
  });

  test('a wrong answer is marked in words and icons, the best answer is shown, with the reason and the guide link', async ({ page }) => {
    const s = SCENARIOS[0];
    const w = wrongIndex(s), b = bestIndex(s);
    await choices(page).nth(w).click();
    await expect(choices(page).nth(w)).toHaveClass(/sel-bad/);
    await expect(choices(page).nth(w)).toContainText('Your answer: not the best');
    await expect(choices(page).nth(w).locator('.k')).toHaveText('\u2715');
    await expect(choices(page).nth(b)).toHaveClass(/is-best/);
    await expect(choices(page).nth(b)).toContainText('Best first step');
    await expect(choices(page).nth(b).locator('.k')).toHaveText('\u2713');
    await expect(page.locator('.why')).toContainText('Not the best first step.');
    await expect(page.locator('.why')).toContainText(s.choices[w].why);
    await expect(page.locator('.why')).toContainText(s.choices[b].why);
    await expect(page.locator('.why a')).toHaveAttribute('href', new RegExp(`/blob/main/${s.guide}$`));
    await expect(page.locator('.why a')).toContainText('Reminders Not Arriving');
    await expect(page.locator('.why')).toHaveAttribute('aria-live', 'polite');
    await expect(page.getByRole('button', { name: 'Next scenario' })).toBeFocused();
    // locked after answering (aria-disabled, so the click needs force)
    await choices(page).nth(b).click({ force: true });
    await expect(choices(page).nth(w)).toHaveClass(/sel-bad/);
    await expect(choices(page).nth(b)).not.toHaveClass(/sel-ok/);
  });

  test('the best answer is marked correct', async ({ page }) => {
    const s = SCENARIOS[0];
    await choices(page).nth(bestIndex(s)).click();
    await expect(choices(page).nth(bestIndex(s))).toHaveClass(/sel-ok/);
    await expect(choices(page).nth(bestIndex(s))).toContainText('Your answer: best first step');
    await expect(page.locator('.why')).toContainText('Correct.');
  });

  test('the whole flow works from the keyboard, then Try missed scenarios replays only the missed one, then Start again resets', async ({ page }) => {
    // scenario 1: best, by keyboard
    await choices(page).nth(bestIndex(SCENARIOS[0])).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter'); // Next scenario has focus
    await expect(page.locator('.prog span')).toHaveText('Scenario 2 of 3');
    await expect(page.locator('#sim h2')).toBeFocused();
    // scenario 2: wrong
    await choices(page).nth(wrongIndex(SCENARIOS[1])).click();
    await page.getByRole('button', { name: 'Next scenario' }).click();
    // scenario 3: best, last button says See result
    await choices(page).nth(bestIndex(SCENARIOS[2])).click();
    await page.getByRole('button', { name: 'See result' }).click();

    await expect(page.locator('#res h2')).toHaveText('Your Result');
    await expect(page.locator('#res h2')).toBeFocused();
    await expect(page.locator('#sim')).toBeHidden();
    await expect(page.locator('.ring')).toHaveAccessibleName('2 of 3 correct');
    await expect(page.locator('.ring')).toHaveText('2/3');
    const review = page.locator('.rv li');
    await expect(review).toHaveCount(3);
    await expect(review.nth(0).locator('.m')).toHaveAccessibleName('Correct');
    await expect(review.nth(1).locator('.m')).toHaveAccessibleName('Missed');
    await expect(review.nth(1)).toContainText(SCENARIOS[1].title);
    await expect(review.nth(1)).toContainText('You chose: ' + SCENARIOS[1].choices[wrongIndex(SCENARIOS[1])].text);
    await expect(review.nth(1)).toContainText('Best first step: ' + SCENARIOS[1].choices[bestIndex(SCENARIOS[1])].text);
    await expect(review.nth(1).locator('a')).toHaveAttribute('href', new RegExp(`/blob/main/${SCENARIOS[1].guide}$`));

    await page.getByRole('button', { name: 'Try missed scenarios (1)' }).click();
    await expect(page.locator('.prog span')).toHaveText('Scenario 1 of 1');
    await expect(page.locator('#sim h2')).toHaveText(SCENARIOS[1].title);
    await expect(page.locator('#sim')).toContainText('Trying the scenarios you missed');
    await choices(page).nth(bestIndex(SCENARIOS[1])).click();
    await page.getByRole('button', { name: 'See result' }).click();
    await expect(page.locator('.ring')).toHaveText('3/3');
    await expect(page.getByRole('button', { name: /Try missed/ })).toHaveCount(0);
    await expect(page.locator('#res')).toContainText('Well done.');

    await page.getByRole('button', { name: 'Start again' }).click();
    await expect(page.locator('#res')).toBeHidden();
    await expect(page.locator('.prog span')).toHaveText('Scenario 1 of 3');
    await expect(page.locator('#sim h2')).toHaveText(SCENARIOS[0].title);
    await expect(page.locator('.ch button.sel-ok, .ch button.sel-bad')).toHaveCount(0);
  });

  test('missing every scenario scores 0/3 and Try missed offers all three', async ({ page }) => {
    for (let i = 0; i < 3; i++) {
      await choices(page).nth(wrongIndex(SCENARIOS[i])).click();
      await page.locator('.sim-actions .btn').click();
    }
    await expect(page.locator('.ring')).toHaveText('0/3');
    await page.getByRole('button', { name: 'Try missed scenarios (3)' }).click();
    await expect(page.locator('.prog span')).toHaveText('Scenario 1 of 3');
  });
});

for (const theme of ['dark', 'light']) {
  for (const width of [1440, 1280, 390]) {
    test(`layout at ${width}px in ${theme}: nothing scrolls sideways and controls are at least 44px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
      const noOverflow = async (label) => {
        const w = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: document.documentElement.clientWidth }));
        expect(w.doc, `${label}: page is wider than the window`).toBeLessThanOrEqual(w.win);
      };
      const bigEnough = async (selector, label) => {
        for (const box of await page.locator(selector).evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { h: r.height, w: r.width, t: e.textContent.trim().slice(0, 20) }; }))) {
          expect(box.h, `${label} "${box.t}" height`).toBeGreaterThanOrEqual(43.5);
          expect(box.w, `${label} "${box.t}" width`).toBeGreaterThanOrEqual(43.5);
        }
      };
      await page.goto('/#catalog');
      await noOverflow('catalog');
      await bigEnough('.pb-tabs button, .pb-chips button, .pb-bar input, .pb-crumbs a', 'catalog control');
      await page.getByRole('button', { name: /Show all/ }).click();
      await noOverflow('catalog expanded');
      await page.getByRole('tab', { name: /Triage Simulator/ }).click();
      await noOverflow('simulator');
      await bigEnough('.ch button', 'choice');
      await page.locator('.ch button').nth(0).click();
      await noOverflow('simulator answered');
      await bigEnough('.sim-actions .btn, .why a', 'action');
      for (let i = 0; i < 3; i++) { await page.locator('.sim-actions .btn').click(); if (i < 2) await page.locator('.ch button').nth(0).click(); }
      await noOverflow('result');
      await bigEnough('#res .btn, #res .rv a', 'result control');
      await page.goto('/#catalog');
      await bigEnough('#tb .gt', 'guide link');
    });

  }
  for (const width of [1440, 390]) {
    test(`axe finds no violations at ${width}px in ${theme}`, async ({ page }) => {
      test.setTimeout(90000); // seven scans in one test, and Firefox is slow when other tests run beside it
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
      const scan = async (label) => {
        await page.evaluate(() => new Promise((done) => { window.scrollTo({ top: 0, behavior: 'instant' }); requestAnimationFrame(() => requestAnimationFrame(done)); })); // the sticky header would otherwise sit over part of the page and axe would measure that
        const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
        expect(r.violations.map((v) => `${label}: ${v.id} ${v.nodes.map((n) => n.target.join(' ') + ' ' + (n.any[0] ? n.any[0].message : '')).join(' | ')}`), label).toEqual([]);
      };
      await page.goto('/#catalog');
      await expect(page.locator('#tb tr')).toHaveCount(10);
      await scan('catalog');
      await page.getByRole('button', { name: /Show all/ }).click();
      await scan('catalog expanded');
      await page.getByRole('button', { name: 'Troubleshooting', exact: true }).click();
      await page.getByRole('searchbox').fill('zzzz');
      await scan('catalog empty state');
      await page.getByRole('tab', { name: /Triage Simulator/ }).click();
      await scan('simulator question');
      await page.locator('.ch button').nth(wrongIndex(SCENARIOS[0])).click();
      await scan('simulator wrong answer');
      await page.locator('.sim-actions .btn').click();
      await page.locator('.ch button').nth(bestIndex(SCENARIOS[1])).click();
      await scan('simulator right answer');
      await page.locator('.sim-actions .btn').click();
      await page.locator('.ch button').nth(wrongIndex(SCENARIOS[2])).click();
      await page.locator('.sim-actions .btn').click();
      await scan('result');
    });
  }
}

test('prefers-reduced-motion switches transitions and animations off', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(baseURL + '/');
  const t = await page.evaluate(() => [...document.querySelectorAll('.pb-chips button, .pb-tabs button, .ch button, .btn, a')].map((e) => getComputedStyle(e).transitionDuration));
  expect(t.length).toBeGreaterThan(5);
  for (const d of t) expect(d).toBe('0s');
  await ctx.close();
});
