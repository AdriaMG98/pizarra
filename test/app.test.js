// Browser-mode smoke test of the app itself (index.html without Electron), in headless Chromium.
// Needs Playwright in render/ (cd render && npm ci && npx playwright install chromium).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');
function playwright() {
  // same lookup order as render/laminas-a-png.cjs
  const req = createRequire(path.join(ROOT, 'render', 'laminas-a-png.cjs'));
  for (const c of ['playwright', process.env.PIZARRA_PLAYWRIGHT].filter(Boolean)) {
    try { return req(c); } catch { /* next */ }
  }
  throw new Error('Playwright not found: run `npm ci` and `npx playwright install chromium` in render/');
}

test('opens a lesson, moves between slides, draws, undoes and keeps the drawing in its slide', async () => {
  const { chromium } = playwright();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href);
    await page.waitForFunction(() => window.__pizarra);

    // open the sample through the hidden file input, as the «open» button does in a browser
    await page.setInputFiles('#file', path.join(ROOT, 'examples', 'sample.json'));
    await page.waitForFunction(() => document.querySelector('#nl').textContent === '1 / 5');

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.textContent('#nl'), '3 / 5');
    await page.keyboard.press('End');
    assert.equal(await page.textContent('#nl'), '5 / 5');
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.textContent('#nl'), '2 / 5');

    const pens = () => page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('pizarra-v2'));
      return s.doc.laminas.map(l => l.objs.filter(o => o.type === 'pen').length);
    });

    // draw one stroke with the pen on slide 2
    await page.keyboard.press('p');
    await page.mouse.move(600, 700);
    await page.mouse.down();
    for (let x = 600; x <= 1000; x += 20) await page.mouse.move(x, 700 + (x % 40));
    await page.mouse.up();
    await page.waitForTimeout(400); // the browser copy is saved 250 ms after the last change
    assert.deepEqual(await pens(), [0, 1, 0, 0, 0]);

    // undo removes it, redo brings it back
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(400);
    assert.deepEqual(await pens(), [0, 0, 0, 0, 0]);
    await page.keyboard.press('Control+Shift+z');
    await page.waitForTimeout(400);
    assert.deepEqual(await pens(), [0, 1, 0, 0, 0]);

    // add a slide after the current one
    await page.click('#addl');
    assert.equal(await page.textContent('#nl'), '3 / 6');
    await page.waitForTimeout(400);

    // after a reload the browser copy comes back (theme, slides and ink)
    await page.reload();
    await page.waitForFunction(() => window.__pizarra);
    assert.equal(await page.textContent('#nl'), '3 / 6');
    assert.deepEqual((await pens()).slice(0, 2), [0, 1]);

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('a file that is not a lesson is rejected with a message and nothing changes', async () => {
  const { chromium } = playwright();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href);
    await page.waitForFunction(() => window.__pizarra);
    const before = await page.textContent('#nl');
    await page.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello": 1}') });
    await page.waitForFunction(() => document.querySelector('#toast').classList.contains('show'));
    assert.equal(await page.textContent('#toast'), 'Ese fichero no es una pizarra válida');
    assert.equal(await page.textContent('#nl'), before);
  } finally {
    await browser.close();
  }
});
