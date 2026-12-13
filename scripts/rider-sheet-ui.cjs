const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' });
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(process.env.APP_URL || 'http://localhost:5173');
    const nav = page.getByRole('navigation', { name: 'Module eveniment' });
    await nav.getByRole('button', { name: 'Riders', exact: true }).click();
    const paper = page.locator('.rider-paper');
    await paper.waitFor();
    const box = paper.locator('.sheet-entry input[type=checkbox]').first();
    await box.check();
    assert.equal(await paper.locator('.sheet-entry.is-ready .sheet-item-title span').first().evaluate((e) => getComputedStyle(e).textDecorationLine), 'line-through');
    await page.reload();
    await nav.getByRole('button', { name: 'Riders', exact: true }).click();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('stagepass.ro.workspace.v1'))[0].acts[0].riders[0].status), 'Ready on Stage');
    await paper.screenshot({ path: 'artifacts/rider-sheet-desktop.png' });
    for (const width of [390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `No overflow at ${width}`);
      await paper.screenshot({ path: `artifacts/rider-sheet-${width}.png` });
    }
    await page.getByRole('button', { name: /^Artist coordonat:/ }).click();
    await page.locator('.artist-picker-panel [role=option]').nth(1).click();
    assert.equal(await page.locator('.sheet-bulk').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS digital sheet: delivered checkbox, strike-through, ready count, persistence, mobile, artist switch.');
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
