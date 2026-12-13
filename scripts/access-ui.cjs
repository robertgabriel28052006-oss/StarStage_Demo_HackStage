// Access desk: filters, search, sorting, expandable detail, bulk approval and the single-approval QR flow.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
  fs.mkdirSync('artifacts', { recursive: true });
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(process.env.APP_URL || 'http://localhost:5173/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const nav = page.getByRole('navigation', { name: 'Module eveniment' });
  await nav.getByRole('button', { name: 'Acces', exact: true }).click();
  const desk = page.getByRole('region', { name: 'Acreditări', exact: true });
  await desk.waitFor();
  const rows = desk.locator('.acc-row');
  // Search is deferred, so counts settle a frame later: poll instead of reading once.
  const settle = async (check) => { for (let i = 0; i < 40; i++) { if (check(await rows.count())) return; await page.waitForTimeout(50); } assert.fail('row count did not settle at ' + await rows.count()); };
  const pending = await rows.count();
  assert(pending >= 2, 'demo has pending requests');
  await page.screenshot({ path: 'artifacts/access-pending.png' });

  // All view, search and filters narrow the same list.
  await desk.getByRole('button', { name: /^Toate/ }).click();
  const total = await rows.count();
  assert(total > pending);
  await desk.getByRole('searchbox').fill('Ioana');
  await settle((n) => n === 1);
  await desk.getByRole('button', { name: 'Resetează filtrele' }).first().click();
  await settle((n) => n === total);
  await desk.getByLabel('Tip', { exact: true }).selectOption('guest');
  await settle((n) => n < total);
  await desk.getByLabel('Tip', { exact: true }).selectOption('');

  // Sorting by person flips order.
  await desk.getByRole('button', { name: 'Persoană' }).click();
  const first = await rows.first().locator('strong').innerText();
  await desk.getByRole('button', { name: 'Persoană' }).click();
  assert.notEqual(await rows.first().locator('strong').innerText(), first);

  // Expandable detail.
  await rows.first().locator('.acc-expand').click();
  await desk.locator('.acc-detail').waitFor();
  await page.screenshot({ path: 'artifacts/access-all.png' });

  // Bulk approval issues wristbands without opening dialogs.
  await desk.getByRole('button', { name: /^De aprobat/ }).click();
  await desk.getByRole('checkbox', { name: 'Selectează toate cererile în așteptare din listă' }).check();
  await desk.getByRole('button', { name: `Aprobă ${pending}` }).click();
  assert.equal(await rows.count(), 0);
  assert.equal(await page.getByRole('dialog').count(), 0);
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('stagepass.ro.workspace.v1')));
  const people = data[0].acts.flatMap((a) => [...a.crew, ...a.guest]);
  assert.equal(people.filter((p) => p.status === 'Pending').length, 0);
  assert(people.filter((p) => p.status === 'Approved').every((p) => p.pass));
  assert(data[0].log.some((e) => /cereri aprobate|cerere aprobate/.test(e.text)));

  // Wristband QR stays reachable from the row.
  await desk.getByRole('button', { name: /^Aprobate/ }).click();
  await rows.first().getByRole('button', { name: /^Brățara lui/ }).click();
  await page.getByRole('dialog').locator('.qr').waitFor();
  await page.getByRole('dialog').getByRole('button', { name: 'Închide', exact: true }).click();

  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'artifacts/access-dark.png' });
  await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(800);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no page overflow at 390');
  await page.screenshot({ path: 'artifacts/access-390.png' });

  await page.evaluate(() => localStorage.clear());
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('PASS: access views, search, filters, sorting, detail, bulk approval, wristband QR, dark, mobile.');
})().catch((e) => { console.error(e); process.exit(1); });
