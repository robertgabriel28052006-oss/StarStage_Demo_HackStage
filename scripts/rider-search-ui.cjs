// Riders (organizer): search by artist name or requirement text, diacritic-insensitive; empty state; Escape clears.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(process.env.APP_URL || 'http://localhost:5173/');
  await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.getByRole('navigation', { name: 'Module eveniment' }).getByRole('button', { name: 'Riders', exact: true }).click();
  const search = page.getByRole('searchbox', { name: 'Caută în riders după artist sau cerință' });
  await search.waitFor();
  const sheets = page.locator('.rider-paper');
  const all = await sheets.count();
  assert(all > 1, 'several artists before searching');
  const names = await page.locator('.rider-filter button').allInnerTexts();
  const target = names[1].split('\n')[0].trim();

  // Artist name, partial and lower-case.
  await search.fill(target.slice(0, 4).toLowerCase());
  await page.waitForTimeout(150);
  assert(await sheets.count() >= 1 && await sheets.count() < all, 'name search narrows the sheets');
  assert.match(await sheets.first().innerText(), new RegExp(target, 'i'));
  assert.match(await page.locator('.rider-search small').innerText(), new RegExp(`din ${all} artiști`));

  // Requirement text without diacritics: "apa" finds "apă".
  await search.fill('apa plata');
  await page.waitForTimeout(150);
  assert(await sheets.count() >= 1, 'requirement search finds a rider');
  assert.match(await sheets.first().innerText(), /apă plată/i);

  // No match → explicit empty state.
  await search.fill('zzqx-nu-exista');
  await page.waitForTimeout(150);
  assert.equal(await sheets.count(), 0);
  assert.match(await page.locator('.rider-search-empty').innerText(), /Niciun artist sau cerință/);

  // Escape clears and restores every artist.
  await search.press('Escape');
  assert.equal(await search.inputValue(), '');
  assert.equal(await sheets.count(), all);

  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await search.fill('apa');
  await page.waitForTimeout(600);
  await page.locator('.rider-search').screenshot({ path: 'artifacts/rider-search-dark.png' });
  await page.evaluate(() => localStorage.clear());
  assert.deepEqual(errors, []);
  await browser.close();
  console.log(`PASS: rider search by artist («${target}») and requirement (apa → apă), count, empty state, Escape, dark.`);
})().catch((e) => { console.error(e); process.exit(1); });
