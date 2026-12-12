const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  if (!process.env.RIDER_DOCX) throw new Error('Set RIDER_DOCX to the document to test.');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(process.env.APP_URL || 'http://localhost:5173');
    await page.getByRole('navigation', { name: 'Module eveniment' }).getByRole('button', { name: 'Riders', exact: true }).click();
    await page.getByLabel('Încarcă document rider').setInputFiles(process.env.RIDER_DOCX);
    await page.getByRole('button', { name: 'Extrage cerințe', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Verifică cerințele extrase' });
    await dialog.waitFor();
    const mapping = await dialog.locator('.rider-import-mapping label').allTextContents();
    console.log(JSON.stringify({ mapping, items: await dialog.locator('article').count() }));
    assert.equal(mapping.length, 8);
    assert(await dialog.getByLabel('Destinație DON TOLIVER').isVisible());
    assert(await dialog.getByLabel('Destinație ALINA EREMIA').count());
    await page.screenshot({ path: 'artifacts/day2-review.png', fullPage: true });
    await dialog.getByRole('button', { name: /^Importă / }).click();
    const data = await page.evaluate(() => JSON.parse(localStorage.getItem('stagepass.ro.workspace.v1')));
    const acts = data[0].acts;
    for (const name of ['DON TOLIVER','GUCCI MANE','RICH AMIRI','ANITTA','TRIPPY RED','LIL TJAY','SMILEY','ALINA EREMIA']) {
      assert(acts.find((a) => a.name === name)?.riders.length, `${name} receives its own rider`);
    }
    const don = acts.find((a) => a.name === 'DON TOLIVER');
    assert.deepEqual([...new Set(don.riders.map((r) => r.location))].sort(), ['DR 1','DR 2','DR 3']);
    assert(don.riders.some((r) => r.tech && /Speakers/.test(r.name)));
    assert(!don.riders.some((r) => /Body Armor/i.test(r.name)), 'Anitta requirements must not leak');
    const rich = acts.find((a) => a.name === 'RICH AMIRI');
    assert(rich.riders.some((r) => /ASSORTED FRUIT.*PINEAPPLE.*GRAPE/.test(r.name)), 'Wrapped requirement remains joined');
    await page.getByRole('button', { name: 'Extrage cerințe', exact: true }).click();
    await dialog.waitFor();
    assert(await dialog.getByRole('button', { name: 'Importă 0 cerințe', exact: true }).isDisabled());
    assert.deepEqual(errors, []);
    console.log('PASS real DOCX upload, local extraction, 8 destinations, room isolation, continuation, technical classification, duplicate prevention.');
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
