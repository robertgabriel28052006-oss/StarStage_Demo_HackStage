const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/api/rider/status', (route) => route.fulfill({ json: { configured: true } }));
    await page.route('**/api/rider/extract', (route) => route.fulfill({ json: { items: [
      { name: '2 monitoare', category: 'Technical & Stage', tech: true, notes: 'La scenă', page: 1, quote: '2 monitors' },
      { name: '12 ape', category: 'Hospitality & Green Room', tech: false, notes: '', page: 2, quote: '12 waters' },
    ] } }));
    await page.goto(process.env.APP_URL || 'http://localhost:5173');
    await page.getByRole('navigation', { name: 'Module eveniment' }).getByRole('button', { name: 'Riders', exact: true }).click();
    const before = await page.locator('.rider-paper .sheet-entry').count();
    await page.getByLabel('Încarcă document rider').setInputFiles({ name: 'artist-rider.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') });
    await page.getByRole('button', { name: 'Extrage cerințe', exact: true }).waitFor();
    await page.reload();
    await page.getByRole('navigation', { name: 'Module eveniment' }).getByRole('button', { name: 'Riders', exact: true }).click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Descarcă artist-rider.pdf', exact: true }).click();
    assert.equal((await download).suggestedFilename(), 'artist-rider.pdf');
    await page.getByRole('button', { name: 'Extrage cerințe', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Verifică cerințele extrase' });
    await dialog.waitFor();
    assert(await dialog.getByRole('button', { name: 'Importă 2 cerințe', exact: true }).isDisabled(), 'Unassigned requirements cannot be imported');
    await dialog.getByLabel('Destinație document').selectOption({ label: 'MIRA' });
    assert.equal(await page.locator('.rider-paper .sheet-entry').count(), before, 'Nothing imported before review');
    await dialog.getByLabel('Cerință 1', { exact: true }).fill('4 monitoare verificate');
    await dialog.getByRole('checkbox', { name: 'Cerința 2', exact: true }).uncheck();
    await dialog.getByRole('button', { name: 'Importă 1 cerințe', exact: true }).click();
    assert.equal(await page.locator('.rider-paper .sheet-entry').count(), before + 1);
    await page.locator('.rider-paper .sheet-entry').filter({ hasText: '4 monitoare verificate' }).waitFor();
    await page.getByRole('button', { name: 'Extrage cerințe', exact: true }).click();
    await dialog.waitFor();
    assert(await dialog.getByRole('checkbox', { name: 'Deja importată', exact: true }).isDisabled());
    await dialog.getByRole('button', { name: 'Închide verificarea', exact: true }).click();
    assert((await page.locator('.rider-upload').boundingBox()).height < 180, 'Upload panel stays compact');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: 'artifacts/rider-documents.png', fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: 'artifacts/rider-documents-mobile.png', fullPage: true });
    assert.deepEqual(errors, []);
    for (const file of [
      { name: 'word-rider.doc', mimeType: 'application/msword', buffer: Buffer.from([208,207,17,224,161,177,26,225]) },
      { name: 'word-rider.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.concat([Buffer.from([80,75,3,4]), Buffer.from('[Content_Types].xml word/document.xml')]) },
    ]) {
      await page.getByLabel('Încarcă document rider').setInputFiles(file);
      const row = page.locator('.rider-document').filter({ hasText: file.name });
      await row.waitFor();
      await page.reload();
      await page.getByRole('navigation', { name: 'Module eveniment' }).getByRole('button', { name: 'Riders', exact: true }).click();
      const downloaded = page.waitForEvent('download');
      await row.getByRole('button', { name: `Descarcă ${file.name}`, exact: true }).click();
      assert.equal((await downloaded).suggestedFilename(), file.name);
      await row.getByRole('button', { name: 'Extrage cerințe', exact: true }).click();
      await dialog.waitFor();
      await dialog.getByLabel('Destinație document').selectOption({ label: 'MIRA' });
      await dialog.getByRole('button', { name: 'Importă 2 cerințe', exact: true }).click();
      await row.getByText('2 cerințe importate', { exact: false }).waitFor();
    }
    console.log('PASS PDF persistence, download, AI review (mock), edit/select, import, duplicate prevention, mobile');
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
