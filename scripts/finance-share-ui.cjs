// Scoped accountant links (Manager & Organizator), document types, two settlement states, live artist net, no green hues.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = process.env.APP_URL || 'http://localhost:5173/';
(async () => {
  fs.mkdirSync('artifacts', { recursive: true });
  const browser = await browser0();
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base); await page.evaluate(() => localStorage.clear()); await page.reload();
  const nav = page.getByRole('navigation', { name: 'Module eveniment' });
  const euros = (s) => Number(s.replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.'));

  // Organizer: no "Timp pe categorii" anywhere on the overview.
  assert.equal(await page.getByText(/Timp pe categorii/i).count(), 0);

  // Manager → Finance → accountant link.
  await page.getByRole('combobox', { name: 'Cont activ' }).selectOption({ label: 'Manager' });
  await nav.getByRole('button', { name: 'Finanțe', exact: true }).click();
  const share = page.getByRole('region', { name: 'Link Contabil' });
  await share.waitFor();
  assert.match(await share.locator('code').innerText(), /demo=contabil&from=1/);
  await share.getByRole('button', { name: 'Copiază link' }).click();
  await share.getByRole('button', { name: 'Copiat' }).waitFor();
  const net = page.locator('.earnings-net strong').first();
  const netBefore = euros(await net.innerText());
  await share.getByRole('button', { name: 'Deschide link Contabil' }).click();

  // Accountant: Finance only, no role switcher, scoped banner.
  assert.deepEqual(await nav.getByRole('button').allInnerTexts(), ['Finanțe']);
  assert.equal(await page.getByRole('combobox', { name: 'Cont activ' }).count(), 0);
  assert.match(await page.locator('.phantom-bar').innerText(), /Acces Contabil · doar Finanțe/);
  assert.equal(await page.getByRole('region', { name: 'Link Contabil' }).count(), 0);

  // Fast entry: Factură, De decontat, then settle with one click.
  await page.getByRole('button', { name: 'Cheltuieli & decontări' }).click();
  await page.getByRole('button', { name: 'Cheltuială', exact: true }).click();
  const dialog = page.locator('dialog[open]');
  await dialog.getByLabel('Descriere *').fill('Test contabil · hotel');
  await dialog.getByLabel('Sumă (€) *').fill('100');
  await dialog.getByLabel('Tip document').selectOption('Factură');
  await dialog.getByLabel('Nr. / notă document').fill('F-2027-001');
  await dialog.getByLabel('Decontare').selectOption('De decontat');
  await dialog.getByRole('button', { name: /Salvează/ }).click();
  const row = page.locator('.ledger-row').filter({ hasText: 'Test contabil · hotel' });
  assert.match(await row.innerText(), /Factură/);
  const state = row.locator('.settle-state');
  assert.equal(await state.innerText(), 'De decontat');
  await state.click();
  assert.equal(await state.innerText(), 'Decontat');
  const options = await page.locator('dialog').count();
  assert.equal(options, 0);
  await page.getByRole('button', { name: 'Încasări & net' }).click();
  const netAfter = euros(await net.innerText());
  assert.ok(netAfter < netBefore, `artist net drops live (${netBefore} → ${netAfter})`);
  await page.screenshot({ path: 'artifacts/finance-contabil.png', fullPage: true });

  // Back to manager; the entry persisted.
  await page.locator('.phantom-bar').getByRole('button', { name: 'Înapoi la manager' }).click();
  await nav.getByRole('button', { name: 'Finanțe', exact: true }).click();
  await page.getByRole('button', { name: 'Cheltuieli & decontări' }).click();
  assert.equal(await page.locator('.ledger-row').filter({ hasText: 'Test contabil · hotel' }).count(), 1);

  // Artist sees the same net live.
  await page.getByRole('combobox', { name: 'Cont activ' }).selectOption({ label: 'Artist' });
  await nav.getByRole('button', { name: 'Câștiguri', exact: true }).click();
  assert.equal(euros(await page.locator('.earnings-net strong').first().innerText()), netAfter);

  // Organizer link opens straight from the URL, scoped to Finance.
  await page.getByRole('combobox', { name: 'Cont activ' }).selectOption({ label: 'Organizator' });
  await nav.getByRole('button', { name: 'Finanțe', exact: true }).click();
  const orgUrl = 'http://' + await page.getByRole('region', { name: 'Link Contabil' }).locator('code').innerText();
  assert.match(orgUrl, /from=3/);
  const second = await context.newPage();
  second.on('pageerror', (e) => errors.push(e.message));
  await second.goto(orgUrl);
  assert.deepEqual(await second.getByRole('navigation', { name: 'Module eveniment' }).getByRole('button').allInnerTexts(), ['Finanțe']);
  assert.match(await second.locator('.phantom-bar').innerText(), /Înapoi la organizator/);
  await second.close();

  // No green hues in the Finance view, light and dark.
  const greens = () => page.evaluate(() => {
    const hits = [];
    for (const el of document.querySelectorAll('.content-panel *')) {
      for (const prop of ['color', 'backgroundColor', 'borderTopColor']) {
        const m = getComputedStyle(el)[prop].match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/);
        if (!m || (m[4] !== undefined && Number(m[4]) === 0)) continue;
        const [r, g, b] = m.slice(1, 4).map(Number);
        if (g > r + 18 && g > b + 8) hits.push(`${el.className || el.tagName} ${prop} ${m[0]}`);
      }
    }
    return hits;
  });
  assert.deepEqual(await greens(), []);
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await page.waitForTimeout(900);
  assert.deepEqual(await greens(), []);
  await page.screenshot({ path: 'artifacts/finance-org-dark.png', fullPage: true });

  await page.evaluate(() => localStorage.clear());
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('PASS: no time-by-category, Manager & Organizator accountant links (copy, open, direct URL), Finance-only scope, document type, De decontat ⇄ Decontat, live artist net, no green, dark.');
})().catch((e) => { console.error(e); process.exit(1); });
function browser0() { return chromium.launch(); }
