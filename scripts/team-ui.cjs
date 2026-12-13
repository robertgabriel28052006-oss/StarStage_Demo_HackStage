// Team page: artist selector, scoped totals, info tips, compact event teams with contextual edit.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(process.env.APP_URL || 'http://localhost:5173/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('navigation', { name: 'Module eveniment' }).getByRole('button', { name: 'Team', exact: true }).click();

  // One page title only; the old in-page "Team" heading is gone.
  assert.equal(await page.locator('.team-page h2').count(), 0, 'no second Team heading inside the page');
  // Totals state their scope.
  assert.match(await page.locator('.team-stats').innerText(), /Tot evenimentul/);
  assert.match(await page.locator('.team-quota').first().innerText(), /Echipă \d+\/\d+/i);

  // Info tip: hidden until focus, then readable.
  const tip = page.getByRole('button', { name: 'Despre echipa artistului' });
  assert(!(await page.locator('.info-tip [role=tooltip]').first().isVisible()));
  await tip.focus();
  assert(await page.locator('.info-tip [role=tooltip]').first().isVisible());

  // Coordinator call link and contextual edit.
  const team = page.locator('.event-team').first();
  assert.match(await team.locator('a.event-team-contact').getAttribute('href'), /^tel:\+?\d+/);
  const edit = team.getByRole('button', { name: /^Editează / });
  assert.equal(await edit.evaluate((el) => getComputedStyle(el).opacity), '0');
  await edit.focus();
  assert.equal(await edit.evaluate((el) => getComputedStyle(el).opacity), '1');

  // Artist selector switches the event teams to the chosen artist.
  const picker = page.getByRole('combobox', { name: 'Artist selectat' });
  const options = await picker.locator('option').allInnerTexts();
  assert(options.length >= 1);
  // The demo has one artist per event; switching is checked when there is a second one.
  if (options.length > 1) {
    await picker.selectOption({ label: options[1] });
    await page.getByRole('heading', { name: `Echipele evenimentului pentru ${options[1]}` }).waitFor();
  } else {
    await page.getByRole('heading', { name: `Echipele evenimentului pentru ${options[0]}` }).waitFor();
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no overflow at 390');
  await page.evaluate(() => localStorage.clear());
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('PASS: team heading, scoped totals, info tips, coordinator call, contextual edit, artist selector, mobile.');
})().catch((e) => { console.error(e); process.exit(1); });
