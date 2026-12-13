// Single-pass multi-artist rider import: every artist detected, missing ones created, one row per document.
// RIDER_DOCX must point at a multi-artist rider (e.g. DAY 2.docx).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
  assert(process.env.RIDER_DOCX, 'set RIDER_DOCX');
  fs.mkdirSync('artifacts', { recursive: true });
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(process.env.APP_URL || 'http://localhost:5173/');
  await page.evaluate(() => localStorage.clear()); await page.reload();
  const openRiders = () => page.getByRole('navigation', { name: 'Module eveniment' }).getByRole('button', { name: 'Riders', exact: true }).click();
  await openRiders();
  const docs = page.getByRole('region', { name: 'Documente rider' });
  await docs.waitFor();
  const pills = async () => (await page.locator('.rider-filter button').allInnerTexts()).map((x) => x.split('\n')[0].trim());
  const before = await pills();

  // No debug wording, nothing preloaded.
  assert.equal(await page.getByText(/System check/i).count(), 0);
  assert.equal(await page.locator('.rider-document').count(), 0);

  // One upload: all artists at once, no per-artist buttons.
  await docs.locator('input[type=file]').setInputFiles(process.env.RIDER_DOCX);
  const note = docs.locator('.rider-synth-note');
  await note.waitFor();
  const text = await note.innerText();
  assert.match(text, /\d+ cerințe pentru \d+ artiști/);
  assert.equal(await page.getByRole('button', { name: /^Adaugă «/ }).count(), 0, 'no one-by-one add buttons');
  const added = (await pills()).filter((x) => !before.includes(x));
  const detected = Number(text.match(/pentru (\d+) artiști/)[1]);
  assert.equal(added.length, detected, `every detected artist got a pill (${added.join(', ')})`);
  for (const name of added) assert.match(text, new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

  // The document is listed once, with its artists.
  assert.equal(await page.locator('.rider-document').count(), 1);
  assert.match(await page.locator('.rider-document').innerText(), new RegExp(`${detected} artiști`));
  await page.screenshot({ path: 'artifacts/rider-auto.png', fullPage: true });

  // Each new artist has its own requirements; the pill filter shows one sheet.
  await page.locator('.rider-filter button').filter({ hasText: added[0] }).click();
  assert.equal(await page.locator('.rider-paper').count(), 1);
  assert(await page.locator('.rider-paper .sheet-entry').count() > 0);

  // Re-synthesizing does not duplicate rows or artists.
  const totalBefore = await page.locator('.rider-document').innerText();
  await page.getByRole('button', { name: 'Sintetizează din nou' }).click();
  await page.waitForTimeout(1500);
  assert.equal((await pills()).length, before.length + detected);
  assert.equal(await page.locator('.rider-document').innerText(), totalBefore);

  // Persisted after reload; .docx download still works.
  await page.reload(); await openRiders(); await docs.waitFor();
  assert.equal((await pills()).length, before.length + detected);
  assert.equal(await page.locator('.rider-document').count(), 1);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Descarcă .docx/ }).first().click()]);
  assert.match(download.suggestedFilename(), /\.docx$/);

  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await page.waitForTimeout(900);
  await page.screenshot({ path: 'artifacts/rider-auto-dark.png' });
  await page.evaluate(() => localStorage.clear());
  assert.deepEqual(errors, []);
  await browser.close();
  console.log(`PASS: single-pass import of ${detected} artists (${added.join(', ')}), one document row, no per-artist buttons, no System check, re-sync without duplicates, persistence, .docx download, dark.`);
})().catch((e) => { console.error(e); process.exit(1); });
