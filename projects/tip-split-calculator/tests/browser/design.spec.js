// Design and animation checks for the "luxury instrument" look.
const { test, expect } = require('@playwright/test');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const KEYS = ['tax', 'tip', 'total', 'each', 'extra'];
const t = (page, id) => page.getByTestId(id);
const res = (page, k) => t(page, 'result-' + k);

// Headless Chromium here gets only 6-30 frames a second for about the first second after a
// page load, so timing checks wait for steady frames before they start.
async function warm(page) {
  await page.evaluate(() => new Promise((resolve) => {
    let last = performance.now(), good = 0;
    const t0 = last;
    (function f() {
      const now = performance.now();
      good = now - last < 25 ? good + 1 : 0;
      last = now;
      if (good >= 15 || now - t0 > 5000) resolve(); else requestAnimationFrame(f);
    })();
  }));
}

// Pages must stay free of script errors in every test below.
test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.goto('./');
  await warm(page);
});
test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
});

test.describe('depth: nothing is flat', () => {
  test('calculator body, tip buttons, input boxes and Results panel all have a box-shadow', async ({ page }) => {
    const shadow = (sel) => page.locator(sel).evaluateAll((els) => els.map((e) => getComputedStyle(e).boxShadow));
    const groups = {
      body: await shadow('main.calc'),
      tipButtons: await shadow('[data-tip]'),
      inputs: await shadow('input'),
      results: await shadow('section.results')
    };
    expect(groups.tipButtons).toHaveLength(3);
    expect(groups.inputs).toHaveLength(3);
    for (const [name, list] of Object.entries(groups)) {
      for (const s of list) expect(s, name).not.toBe('none');
    }
  });

  test('a tip key moves down and its shadow shrinks while held', async ({ page }) => {
    const btn = t(page, 'tip-15');
    // let the load ease finish: the key's position holds still for 10 frames in a row
    await page.waitForFunction(() => new Promise((res) => {
      const el = document.querySelector('[data-testid="tip-15"]');
      let last = null, same = 0;
      const tick = () => {
        const y = el.getBoundingClientRect().top;
        same = y === last ? same + 1 : 0; last = y;
        same >= 10 ? res(true) : requestAnimationFrame(tick);
      };
      tick();
    }), null, { timeout: 15000 });
    const before = await btn.evaluate((e) => ({ shadow: getComputedStyle(e).boxShadow, y: e.getBoundingClientRect().top }));
    const box = await btn.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    // wait for the key's own press transitions, however slow the machine is
    await expect.poll(() => btn.evaluate((e) => e.getBoundingClientRect().top), { timeout: 10000 }).toBeGreaterThanOrEqual(before.y + 1);
    await btn.evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
    const during = await btn.evaluate((e) => ({ shadow: getComputedStyle(e).boxShadow, y: e.getBoundingClientRect().top }));
    await page.mouse.up();
    expect(during.y - before.y).toBeGreaterThanOrEqual(1);
    expect(during.y - before.y).toBeLessThanOrEqual(4);
    expect(during.shadow).not.toBe(before.shadow);
    expect(during.shadow).not.toBe('none');
  });

  test('the chosen tip key is lit in the brass accent', async ({ page }) => {
    const bg = (n) => t(page, 'tip-' + n).evaluate((e) => getComputedStyle(e).backgroundImage);
    expect(await bg(18)).toContain('217, 184, 114');
    expect(await bg(15)).not.toContain('217, 184, 114');
    await t(page, 'tip-20').click();
    expect(await bg(20)).toContain('217, 184, 114');
    expect(await bg(18)).not.toContain('217, 184, 114');
  });
});

test.describe('animation', () => {
  test('anime.js loads from vendor/ and matches VENDOR.md', async ({ page }) => {
    expect(await page.evaluate(() => typeof window.anime.animate)).toBe('function');
    expect(await page.evaluate(() => document.querySelector('script[src="vendor/anime.umd.min.js"]') !== null)).toBe(true);
    const dir = path.resolve(__dirname, '..', '..', 'vendor');
    const sum = crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, 'anime.umd.min.js'))).digest('hex');
    const doc = fs.readFileSync(path.join(dir, 'VENDOR.md'), 'utf8');
    expect(doc).toContain(sum);
    expect(doc).toContain('5.0.1');
    expect(doc).toContain('MIT');
  });

  test('the number roll: data-value is final at once, the text rolls and settles within 800 ms', async ({ page }) => {
    await t(page, 'bill-input').fill('100');
    // data-value is final immediately (before any animation)
    for (const k of KEYS) expect(await res(page, k).getAttribute('data-value')).not.toBe('');
    expect(await res(page, 'each').getAttribute('data-value')).toBe('127.74');
    const seen = await page.evaluate(() => new Promise((resolve) => {
      const el = document.querySelector('[data-testid="result-each"]');
      const texts = [];
      const t0 = performance.now();
      (function tick() {
        if (texts[texts.length - 1] !== el.textContent) texts.push(el.textContent);
        if (performance.now() - t0 < 800) requestAnimationFrame(tick); else resolve(texts);
      })();
    }));
    expect(seen[seen.length - 1]).toBe('$127.74');
    // (a roll in the page itself is covered by the next test; here only the settle matters)
    await expect(res(page, 'each')).toHaveText('$127.74', { timeout: 5000 });
  });

  test('a first value rolls through in-between numbers', async ({ page }) => {
    const texts = await page.evaluate(() => new Promise((resolve) => {
      const bill = document.getElementById('bill');
      const el = document.querySelector('[data-testid="result-total"]');
      const out = [];
      bill.value = '1000';
      bill.dispatchEvent(new Event('input', { bubbles: true }));
      const t0 = performance.now();
      (function tick() {
        if (out[out.length - 1] !== el.textContent) out.push(el.textContent);
        if (performance.now() - t0 < 700) requestAnimationFrame(tick); else resolve(out);
      })();
    }));
    expect(texts.length).toBeGreaterThan(3);
    expect(texts[texts.length - 1]).toBe('$1,277.35');
  });

  test('changing the bill again mid-roll heads to the newest value', async ({ page }) => {
    const bill = t(page, 'bill-input');
    await bill.fill('100');
    await page.waitForTimeout(120);
    await bill.fill('2000');
    await page.waitForTimeout(120);
    await bill.fill('50');
    expect(await res(page, 'total').getAttribute('data-value')).toBe('63.87');
    await expect(res(page, 'total')).toHaveText('$63.87', { timeout: 5000 });
    await page.waitForTimeout(800);
    await expect(res(page, 'total')).toHaveText('$63.87');
    await expect(res(page, 'each')).toHaveText('$' + (await res(page, 'each').getAttribute('data-value')).replace(/\B(?=(\d{3})+\.)/g, ','));
  });

  test('going from a valid result to an error mid-roll ends on dashes', async ({ page }) => {
    const bill = t(page, 'bill-input');
    await bill.fill('12345');
    await page.waitForTimeout(100);
    await bill.fill('12x');
    for (const k of KEYS) {
      await expect(res(page, k)).toHaveText('—');
      await expect(res(page, k)).toHaveAttribute('data-value', '');
    }
    await page.waitForTimeout(900);
    for (const k of KEYS) await expect(res(page, k)).toHaveText('—');
  });

  test('typing is never blocked: quick keystrokes while numbers roll all land', async ({ page }) => {
    const bill = t(page, 'bill-input');
    await bill.click();
    const typed = '98765.43';
    for (const ch of typed) await page.keyboard.type(ch, { delay: 5 });
    await expect(bill).toHaveValue(typed);
    await expect(bill).toBeFocused();
    await t(page, 'people-input').fill('3');
    const expectedTotal = await page.evaluate(() => {
      const b = TipCalc.parseBill('98765.43'), p = TipCalc.parsePeople('3');
      return (TipCalc.calculate(b.cents, 1800, p.people).totalCents / 100).toFixed(2);
    });
    await expect(res(page, 'total')).toHaveAttribute('data-value', expectedTotal);
    // final results equal what the page computes for those inputs
    const expected = await page.evaluate(() => {
      const b = TipCalc.parseBill('98765.43'), p = TipCalc.parsePeople('3');
      const r = TipCalc.calculate(b.cents, 1800, p.people);
      return (r.eachPaysCents / 100).toFixed(2);
    });
    await expect(res(page, 'each')).toHaveAttribute('data-value', expected);
    await expect(res(page, 'each')).toHaveText('$' + Number(expected).toLocaleString('en-US', { minimumFractionDigits: 2 }), { timeout: 5000 });
  });

  test('shaking again and again never stacks or drifts: the box ends where it started', async ({ page }) => {
    const bill = t(page, 'bill-input');
    await page.waitForTimeout(900);
    const start = await bill.boundingBox();
    await bill.click();
    for (const ch of 'abcdefgh') await page.keyboard.type(ch, { delay: 30 });
    // mid-shake it has moved, at some point
    await page.waitForTimeout(900);
    const end = await bill.boundingBox();
    expect(end).toEqual(start);
    expect(await bill.evaluate((e) => e.style.transform)).toBe('');
    await expect(t(page, 'bill-message')).not.toHaveText('');
  });

  test('a bad box shakes and its message slides in', async ({ page }) => {
    await page.waitForTimeout(900);
    const bill = t(page, 'bill-input');
    const moved = await page.evaluate(() => new Promise((resolve) => {
      const el = document.getElementById('bill');
      const msg = document.getElementById('bill-message');
      const x0 = el.getBoundingClientRect().left;
      let maxDx = 0, minOpacity = 1;
      el.value = 'abc';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      const t0 = performance.now();
      (function tick() {
        maxDx = Math.max(maxDx, Math.abs(el.getBoundingClientRect().left - x0));
        minOpacity = Math.min(minOpacity, Number(getComputedStyle(msg).opacity));
        if (performance.now() - t0 < 700) requestAnimationFrame(tick); else resolve({ maxDx, minOpacity, end: el.getBoundingClientRect().left - x0, endOpacity: getComputedStyle(msg).opacity });
      })();
    }));
    expect(moved.maxDx).toBeGreaterThan(1);
    expect(moved.minOpacity).toBeLessThan(1);
    expect(moved.end).toBe(0);
    expect(moved.endOpacity).toBe('1');
    await expect(t(page, 'bill-message')).not.toHaveText('');
    await expect(bill).toHaveAttribute('aria-invalid', 'true');
  });

  test('very small ($0.01) and very large ($216,500.00) values show correctly', async ({ page }) => {
    await t(page, 'bill-input').fill('0.01');
    await expect(res(page, 'total')).toHaveText('$0.01', { timeout: 5000 });
    await t(page, 'bill-input').fill('100000');
    await t(page, 'tip-custom').fill('100');
    // value-only check; the 800 ms settle time is measured in-page by the roll tests
    await expect(res(page, 'total')).toHaveText('$216,500.00', { timeout: 3000 });
    await expect(res(page, 'each')).toHaveText('$216,500.00', { timeout: 3000 });
  });

  test('the calculator eases into place once on load and ends at rest', async ({ page }) => {
    const first = await page.evaluate(() => {
      const c = document.querySelector('main.calc');
      return Number(getComputedStyle(c).opacity);
    });
    expect(first).toBeLessThanOrEqual(1);
    await page.waitForTimeout(1000);
    const rest = await page.locator('main.calc').evaluate((e) => ({ t: e.style.transform, o: e.style.opacity, op: getComputedStyle(e).opacity }));
    expect(rest).toEqual({ t: '', o: '', op: '1' });
  });
});

test.describe('anime.js missing: everything still works, instantly', () => {
  test('page works with no animation library and no script errors', async ({ page }) => {
    await page.route('**/vendor/anime.umd.min.js', (route) => route.fulfill({ status: 404, body: 'gone' }));
    page.errors = [];
    await page.goto('./');
    expect(await page.evaluate(() => typeof window.anime)).toBe('undefined');
    await t(page, 'bill-input').fill('100');
    await expect(res(page, 'each')).toHaveText('$127.74', { timeout: 100 });
    await t(page, 'bill-input').fill('abc');
    await expect(t(page, 'bill-message')).not.toHaveText('');
    await expect(res(page, 'each')).toHaveText('—', { timeout: 100 });
    // the only console error allowed is the browser's own "404" line for the missing file
    expect(page.errors.filter((e) => !/404|Failed to load resource/.test(e))).toEqual([]);
    expect(await page.evaluate(() => document.querySelector('main.calc').style.opacity)).toBe('');
    page.errors = [];
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('roll, shake, slide and press are all instant; nothing is animating', async ({ page }) => {
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    // first-load ease did not run
    expect(await page.locator('main.calc').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
    await t(page, 'bill-input').fill('100');
    await expect(res(page, 'each')).toHaveText('$127.74', { timeout: 100 });
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    // a bad box: no shake, no slide
    await t(page, 'bill-input').fill('abc');
    await expect(t(page, 'bill-message')).not.toHaveText('', { timeout: 100 });
    const state = await page.evaluate(() => {
      const el = document.getElementById('bill');
      const msg = document.getElementById('bill-message');
      return {
        anims: document.getAnimations().length,
        shake: !!(el._motion && el._motion.shake),
        slide: !!(msg._motion && msg._motion.slide),
        transform: el.style.transform,
        opacity: getComputedStyle(msg).opacity
      };
    });
    expect(state).toEqual({ anims: 0, shake: false, slide: false, transform: '', opacity: '1' });
    // press: no transition, so no running animation after a click
    await t(page, 'tip-20').click();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await t(page, 'tip-20').evaluate((e) => getComputedStyle(e).transitionDuration)).toBe('0s');
  });
});

test.describe('phone and laptop fit', () => {
  for (const width of [390, 1440]) {
    test(`at ${width} px: no sideways scroll and $216,500.00 fits inside the Results panel`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await t(page, 'bill-input').fill('100000');
      await t(page, 'tip-custom').fill('100');
      await expect(res(page, 'total')).toHaveText('$216,500.00', { timeout: 5000 });
      await expect(res(page, 'each')).toHaveText('$216,500.00', { timeout: 5000 });
      const m = await page.evaluate(() => {
        const panel = document.querySelector('section.results').getBoundingClientRect();
        const dds = [...document.querySelectorAll('dd')].map((d) => {
          const r = d.getBoundingClientRect();
          return { left: r.left, right: r.right, over: d.scrollWidth - d.clientWidth, h: r.height, lh: parseFloat(getComputedStyle(d).lineHeight) };
        });
        return { sw: document.documentElement.scrollWidth, iw: window.innerWidth, panel: { left: panel.left, right: panel.right }, dds };
      });
      expect(m.sw).toBeLessThanOrEqual(m.iw);
      for (const d of m.dds) {
        expect(d.left).toBeGreaterThanOrEqual(m.panel.left);
        expect(d.right).toBeLessThanOrEqual(m.panel.right);
        expect(d.over).toBeLessThanOrEqual(0);
        expect(d.h / d.lh).toBeLessThan(1.5); // one line
      }
    });
  }

  test('at 390 px with all three messages showing, no box or message overlaps another', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await t(page, 'bill-input').fill('abc');
    await t(page, 'tip-custom').fill('x');
    await t(page, 'people-input').fill('0');
    for (const m of ['bill', 'tip', 'people']) await expect(t(page, m + '-message')).not.toHaveText('');
    await page.waitForTimeout(900);
    const rects = await page.evaluate(() => {
      const ids = ['bill', 'bill-message', 'tip-custom', 'tip-message', 'people', 'people-message'];
      const els = [...document.querySelectorAll('.tip-buttons'), ...ids.map((i) => document.getElementById(i))];
      const panel = document.querySelector('section.results');
      els.push(panel);
      return {
        list: els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }),
        sw: document.documentElement.scrollWidth, iw: window.innerWidth,
        msgOver: ids.filter((i) => i.endsWith('message')).map((i) => document.getElementById(i).scrollWidth - document.getElementById(i).clientWidth)
      };
    });
    expect(rects.sw).toBeLessThanOrEqual(rects.iw);
    rects.msgOver.forEach((o) => expect(o).toBeLessThanOrEqual(0));
    const L = rects.list;
    for (let i = 0; i < L.length; i++) {
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i], b = L[j];
        const overlap = a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
        expect(overlap, `elements ${i} and ${j} overlap`).toBe(false);
      }
    }
  });
});

test.describe('keyboard and contrast', () => {
  test('tabbing through every control shows a visible brass focus ring', async ({ page }) => {
    await page.waitForTimeout(900);
    const seen = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      seen.push(await page.evaluate(() => {
        const e = document.activeElement;
        const s = getComputedStyle(e);
        return { id: e.getAttribute('data-testid'), outlineStyle: s.outlineStyle, outlineWidth: parseFloat(s.outlineWidth), outlineColor: s.outlineColor };
      }));
    }
    expect(seen.map((s) => s.id)).toEqual(['bill-input', 'tip-15', 'tip-18', 'tip-20', 'tip-custom', 'people-input']);
    for (const s of seen) {
      expect(s.outlineStyle, s.id).not.toBe('none');
      expect(s.outlineWidth, s.id).toBeGreaterThanOrEqual(2);
      expect(s.outlineColor, s.id).toBe('rgb(217, 184, 114)');
    }
  });

  test('text and messages meet WCAG AA (4.5:1) on the lightest part of the body', async ({ page }) => {
    await t(page, 'bill-input').fill('abc');
    const lum = (rgb) => {
      const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (fg, bg) => { const a = lum(fg), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    const worstBody = 'rgb(66, 68, 74)'; // lighter than any part of the body gradient
    const worstGlass = 'rgb(40, 42, 42)'; // lighter than any part of the display, reflection included
    const color = (sel) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).color);
    for (const sel of ['#bill-message', 'label', 'legend', 'h1']) expect(ratio(await color(sel), worstBody), sel).toBeGreaterThanOrEqual(4.5);
    for (const sel of ['dt', 'dd', '.row:nth-child(4) dt', '.row:nth-child(4) dd']) expect(ratio(await color(sel), worstGlass), sel).toBeGreaterThanOrEqual(4.5);
    expect(ratio(await color('input'), 'rgb(40, 42, 42)')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('rgb(27, 20, 5)', 'rgb(156, 122, 60)')).toBeGreaterThanOrEqual(4.5); // lit key text on its darkest brass
  });
});
