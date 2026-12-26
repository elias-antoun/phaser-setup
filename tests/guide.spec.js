const { test, expect } = require('@playwright/test');

let errors;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/ERR_FAILED|ERR_ABORTED/.test(m.text())) errors.push(m.text());
  });
  // Test runs are not visitors: keep them out of the visit log.
  await page.route(/workers\.dev/, (route) => route.abort());
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test.afterEach(() => expect(errors).toEqual([]));

test('every interaction starts, with motion on and off', async ({ page }) => {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion });
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/ui-ready/);
    await page.mouse.move(400, 200);
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(200);
  }
});

test('without ui.js and ui.css the guide still works', async ({ page }) => {
  await page.route(/\/ui\.(js|css)$/, (route) => route.abort());
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/ui-ready/);
  const copy = page.locator('#connect .copy');
  await copy.click();
  await expect(copy).toHaveText('Copied');
  await page.locator('#help summary').first().click();
  await expect(page.locator('#help details').first().locator('p')).toBeVisible();
});

test('the beam demo has the beam widths of the lab manual', async ({ page }) => {
  // "Array Factor and Beamwidth": 10.3 GHz, 14 mm, source straight ahead.
  const manual = { 8: { hpbw: 13, fnbw: 30 }, 4: { hpbw: 27, fnbw: 62 }, 2: { hpbw: 62, fnbw: 180 } };
  await page.locator('.sim .src').press('Home');
  for (let i = 0; i < 8; i++) await page.locator('.sim .src').press('Shift+ArrowRight');
  await expect(page.locator('.sim .src')).toHaveAttribute('aria-valuenow', '0');
  for (const [n, want] of Object.entries(manual)) {
    await page.getByRole('button', { name: `${n} elements` }).click();
    // Read the widths off the curve as drawn: 30 dB from centre to rim, one point each half degree.
    const got = await page.locator('.sim .lobe').evaluate((path) => {
      const pts = path.getAttribute('d').match(/L[^LZ]+/g).map((s) => s.slice(1).split(',').map(Number));
      const db = pts.map(([x, y]) => (Math.hypot(x - 320, y - 300) / 250 - 1) * 30);
      const mid = 180; // 0 degrees
      let half = mid; while (half < 360 && db[half] > -3.01) half++;
      let nul = half; while (nul < 360 && db[nul + 1] < db[nul]) nul++; // on down to the first null
      return { points: pts.length, hpbw: half - mid, fnbw: nul - mid };
    });
    expect(got.points).toBe(361);
    expect(Math.abs(got.hpbw - want.hpbw), `half-power width for ${n} elements: ${got.hpbw}`).toBeLessThanOrEqual(1);
    expect(Math.abs(got.fnbw - want.fnbw), `width between nulls for ${n} elements: ${got.fnbw}`).toBeLessThanOrEqual(1);
  }
});

test('the demo comes after all the lab instructions, and says so', async ({ page }) => {
  await expect(page.locator('#labs > :last-child')).toHaveClass('sim');
  await expect(page.locator('.sim-head b')).toHaveText('After Lab 2: drag the HB100 and compare');
  // Drawn before anyone touches it: a beam, the HB100 in place, and 8 elements picked.
  await expect(page.locator('.sim .lobe')).toHaveAttribute('d', /^M320 300 L/);
  await expect(page.locator('.sim .src')).toHaveAttribute('aria-valuenow', '20');
  expect(await page.locator('.sim .pill').evaluate((n) => n.offsetWidth)).toBeGreaterThan(40);
});

test('dragging the HB100 moves the beam, and it springs back from past the end', async ({ page }) => {
  const scene = page.locator('.sim svg');
  await scene.scrollIntoViewIfNeeded();
  const b = await scene.boundingBox();
  const at = (deg, r) => [b.x + (320 + r * Math.sin(deg * Math.PI / 180)) * b.width / 640, b.y + (300 - r * Math.cos(deg * Math.PI / 180)) * b.width / 640];
  await page.mouse.move(...at(20, 274));
  await page.mouse.down();
  await page.mouse.move(...at(-45, 274), { steps: 6 });
  await expect(page.locator('.sim-say')).toHaveText('HB100 45\u00b0 to the left. The signal peaks when the array is steered to -45\u00b0.');
  const peak = () => page.locator('.sim .lobe').evaluate((p) => {
    const pts = p.getAttribute('d').match(/L[^LZ]+/g).map((s) => s.slice(1).split(',').map(Number));
    const r = pts.map(([x, y]) => Math.hypot(x - 320, y - 300));
    return r.indexOf(Math.max(...r)) / 2 - 90;
  });
  expect(Math.abs((await peak()) + 45)).toBeLessThanOrEqual(1);
  await page.mouse.move(...at(89, 274), { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('.sim .src')).toHaveAttribute('aria-valuenow', '80');
  await page.locator('.sim .src').press('ArrowLeft');
  await expect(page.locator('.sim .src')).toHaveAttribute('aria-valuenow', '79');
});

test('dots on the setup diagram explain each part', async ({ page }) => {
  await expect(page.locator('.spot')).toHaveCount(8);
  await page.getByRole('button', { name: 'Ethernet cable' }).click();
  await expect(page.locator('.spot-card')).toContainText('10.42.0.1');
  await page.keyboard.press('Escape');
  await expect(page.locator('.spot-card')).not.toHaveClass(/on/);
});

test('commands copy exactly, and quick repeat clicks still end on "Copy"', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const want = ['10.42.0.1', 'python ~/phaser_tests/phaser_minimal_example_2ghz.py',
    'cd ~/pyadi-iio/examples/phaser && python RADAR_FFT_Waterfall.py'];
  for (const [i, text] of want.entries()) {
    const copy = page.locator('.path .copy').nth(i);
    await copy.click();
    await copy.click();
    await expect(copy).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
  }
  await expect(page.locator('.path .copy').last()).toHaveText('Copy', { timeout: 3000 });
});

test('search finds a lab, a step and a problem', async ({ page }) => {
  await page.keyboard.press('Control+k');
  await page.keyboard.type('fmcw');
  await expect(page.locator('.palette [aria-selected="true"]')).toContainText('Lab 12');
  await page.locator('.palette input').fill('aim');
  await expect(page.locator('.palette [aria-selected="true"]')).toContainText('Aim it');
  await page.locator('.palette input').fill('broken');
  await page.keyboard.press('Enter');
  await expect(page.locator('#help details').nth(1)).toHaveAttribute('open', '');
});

test('N and P walk through the sections, and ? lists the shortcuts', async ({ page }) => {
  const current = page.locator('.subnav a[aria-current="true"]');
  for (const name of ['Setup', 'Connect', 'HB100']) {
    await page.keyboard.press('n');
    await expect(current).toHaveText(name);
  }
  await page.keyboard.press('p');
  await expect(current).toHaveText('Connect');
  await page.keyboard.press('?');
  await expect(page.locator('dialog.sheet')).toBeVisible();
});

test('the theme toggle is remembered, and reaches the diagram too', async ({ page }) => {
  const look = () => page.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('.dg-cable')).stroke]);
  expect(await look()).toEqual(['rgb(250, 251, 253)', 'rgb(22, 48, 92)']);
  await page.locator('#theme-toggle').click();
  await page.reload();
  expect(await look()).toEqual(['rgb(10, 17, 32)', 'rgb(157, 174, 201)']);
});

test('nothing overflows on a phone, and every in-page link has a target', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  const dots = () => page.locator('.spot').evaluateAll((spots) => {
    const d = document.querySelector('.diagram svg').getBoundingClientRect();
    return spots.map((s) => Math.round(s.getBoundingClientRect().top - d.top));
  });
  const before = await dots();
  await page.locator('.spot').first().click();
  expect(await dots()).toEqual(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const missing = await page.locator('a[href^="#"]').evaluateAll((links) =>
    links.map((a) => a.getAttribute('href')).filter((href) => !document.querySelector(href)));
  expect(missing).toEqual([]);
});
