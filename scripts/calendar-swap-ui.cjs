// Calendar drag & drop: dropping a block onto another makes the two trade places (one commit, persisted).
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
  // Manager schedule: the artist's own blocks, editable.
  await page.getByRole('combobox', { name: 'Cont activ' }).selectOption({ label: 'Manager' });
  const blocks = page.locator('.track .block.movable');
  await blocks.first().waitFor();
  // Pick two blocks in the same day column, top to bottom.
  const pair = await page.evaluate(() => {
    for (const track of document.querySelectorAll('.track')) {
      const list = [...track.querySelectorAll('.block.movable')].sort((x, y) => x.getBoundingClientRect().top - y.getBoundingClientRect().top);
      for (let i = 0; i + 1 < list.length; i++) {
        const [p, q] = [list[i], list[i + 1]];
        const a = p.getBoundingClientRect(), b = q.getBoundingClientRect();
        if (b.top >= a.bottom && b.height > 14) return [p.getAttribute('aria-label'), q.getAttribute('aria-label')];
      }
    }
    return null;
  });
  assert(pair, 'two stacked blocks on the same day');
  const [first, second] = pair;
  const nameOf = (label) => label.split(/ \d\d:\d\d /)[1];
  const timeOf = (label) => label.match(/(\d\d:\d\d)/)[1];
  const src = page.getByRole('button', { name: first, exact: true });
  const dst = page.getByRole('button', { name: second, exact: true });
  await src.scrollIntoViewIfNeeded();
  const s = await src.boundingBox(), t = await dst.boundingBox();
  // Grab near the top of the source and drop so its top lands inside the target.
  const grabY = s.y + 4;
  await page.mouse.move(s.x + s.width / 2, grabY);
  await page.mouse.down();
  for (let k = 1; k <= 12; k++) await page.mouse.move(s.x + s.width / 2, grabY + ((t.y + Math.min(8, t.height / 3) + 4 - grabY) * k) / 12);
  await page.mouse.up();
  await page.waitForTimeout(400);

  const labels = await blocks.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  const now = (name) => labels.find((l) => nameOf(l) === name);
  assert.equal(timeOf(now(nameOf(first))), timeOf(second), 'dragged block takes the target slot');
  assert.equal(timeOf(now(nameOf(second))), timeOf(first), 'target block moves to the dragged block’s slot');
  const log = await page.evaluate(() => JSON.parse(localStorage.getItem('stagepass.ro.workspace.v1'))[0].log[0].text);
  assert.match(log, /⇄/);

  // Persisted: the role resets on reload, the schedule does not.
  await page.reload();
  await page.getByRole('combobox', { name: 'Cont activ' }).selectOption({ label: 'Manager' });
  await blocks.first().waitFor();
  const after = await blocks.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  assert.equal(timeOf(after.find((l) => nameOf(l) === nameOf(first))), timeOf(second), 'persisted after reload');
  await page.evaluate(() => localStorage.clear());
  assert.deepEqual(errors, []);
  await browser.close();
  console.log(`PASS: «${nameOf(first)}» ${timeOf(first)} ⇄ «${nameOf(second)}» ${timeOf(second)} swapped on drop, logged once, persisted.`);
})().catch((e) => { console.error(e); process.exit(1); });
