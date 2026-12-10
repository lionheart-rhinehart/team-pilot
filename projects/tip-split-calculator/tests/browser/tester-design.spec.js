// Tester's own checks for the luxury design card: edge cases of the motion layer,
// written independently of design.spec.js. Every test fails on any page or console error.
const { test, expect } = require('@playwright/test');

const KEYS = ['tax', 'tip', 'total', 'each', 'extra'];
const t = (page, id) => page.getByTestId(id);
const res = (page, k) => t(page, 'result-' + k);
const money = (plain) => '$' + plain.replace(/\B(?=(\d{3})+\.)/g, ',');

function watchErrors(page, allow) {
  page.errs = [];
  page.on('pageerror', (e) => page.errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !(allow && allow.test(m.text()))) page.errs.push(m.text()); });
}
test.afterEach(async ({ page }) => { expect(page.errs || []).toEqual([]); });

// Records every distinct text of every result for `ms` after running `act` in the page.
// `act` is a string of page code so it runs in the same task as the sampling start.
async function sample(page, act, ms) {
  return page.evaluate(([act, ms]) => new Promise((resolve) => {
    const ids = ['tax', 'tip', 'total', 'each', 'extra'];
    const els = ids.map((k) => document.querySelector('[data-testid="result-' + k + '"]'));
    const out = {}; ids.forEach((k) => { out[k] = []; });
    const fire = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
    // eslint-disable-next-line no-new-func
    new Function('fire', act)(fire);
    const immediate = els.map((e) => e.getAttribute('data-value'));
    const t0 = performance.now();
    let settledAt = null;
    // lateBy: the time of the frame BEFORE the last frame that still showed a non-final value.
    // A frame's text only reflects work done up to the previous frame, so this is the latest
    // moment the page could have settled by; it does not grow when a busy machine skips frames.
    let prev = 0, lateBy = 0;
    (function tick() {
      const now = performance.now() - t0;
      els.forEach((e, i) => { const a = out[ids[i]]; if (a[a.length - 1] !== e.textContent) a.push(e.textContent); });
      const allFinal = els.every((e) => (e.getAttribute('data-value') === '' ? e.textContent === '—'
        : e.textContent === '$' + e.getAttribute('data-value').replace(/\B(?=(\d{3})+\.)/g, ',')));
      if (allFinal && settledAt === null) settledAt = now;
      if (!allFinal) { settledAt = null; lateBy = prev; }
      prev = now;
      if (now < ms) requestAnimationFrame(tick); else resolve({ out, immediate, settledAt, lateBy });
    })();
  }), [act, ms]);
}

// Headless Chromium here gets only 6-30 frames a second for about the first second after a
// page load (measured), so timing checks wait until frames arrive steadily before they start.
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

async function open(page, opts = {}) {
  watchErrors(page, opts.allow);
  if (opts.blockAnime) await page.route('**/anime.umd.min.js', (r) => r.abort());
  await page.goto('./');
  await warm(page);
}

test.describe('tester: motion edge cases', () => {
  test('data-value of all five results is final in the same task as the input event, before any frame', async ({ page }) => {
    await open(page);
    await t(page, 'people-input').fill('4');
    await page.waitForTimeout(800);
    await t(page, 'tip-20').click();
    const r = await sample(page, "fire('bill', '100')", 10);
    expect(r.immediate).toEqual(['8.25', '21.65', '129.90', '32.48', '0.02']);
  });

  test('numbers settle within 0.6 s of the change and actually roll on the way', async ({ page }) => {
    await open(page);
    await page.waitForTimeout(800);
    const r = await sample(page, "fire('bill', '5000')", 1000);
    expect(r.settledAt).not.toBeNull();
    // load-proof: a skipped-frame stall on a busy machine must not count as a slow roll
    expect(r.lateBy).toBeLessThanOrEqual(600);
    expect(r.out.total.length).toBeGreaterThan(3); // it rolled through in-between numbers
    const want = await page.evaluate(() => (TipCalc.calculate(500000, 1800, 1).totalCents / 100).toFixed(2));
    expect(r.out.total[r.out.total.length - 1]).toBe(money(want));
  });

  test('rapid changes mid-roll in both directions: every result ends on the newest value and stays there', async ({ page }) => {
    await open(page);
    await page.waitForTimeout(800);
    const r = await sample(page, `
      fire('bill', '90000');
      setTimeout(() => fire('bill', '3'), 90);
      setTimeout(() => fire('people', '7'), 180);
      setTimeout(() => { document.querySelector('[data-tip="15"]').click(); }, 260);
      setTimeout(() => fire('bill', '777.77'), 330);
    `, 1400);
    const final = await page.evaluate(() => {
      const b = TipCalc.parseBill('777.77'), p = TipCalc.parsePeople('7');
      return TipCalc.calculate(b.cents, 1500, p.people);
    });
    const want = {
      tax: final.taxCents, tip: final.tipCents, total: final.totalCents, each: final.eachPaysCents, extra: final.extraCents
    };
    for (const k of KEYS) {
      const plain = (want[k] / 100).toFixed(2);
      await expect(res(page, k)).toHaveAttribute('data-value', plain);
      expect(r.out[k][r.out[k].length - 1], k).toBe(money(plain));
    }
    // settled and stayed settled to the end of the window (the 0.6 s bound is timed in the test above;
    // here the five timers themselves drift under machine load, so only "ends on the newest" is asserted)
    expect(r.settledAt).not.toBeNull();
  });

  test('valid to error mid-roll: from the error on, every frame shows a dash, never a late number', async ({ page }) => {
    await open(page);
    await page.waitForTimeout(800);
    const frames = await page.evaluate(() => new Promise((resolve) => {
      const fire = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      const els = [...document.querySelectorAll('dd')];
      fire('bill', '99999');
      setTimeout(() => {
        fire('bill', '99999x');
        const seen = new Set();
        const t0 = performance.now();
        (function tick() {
          els.forEach((e) => seen.add(e.textContent + '|' + e.getAttribute('data-value')));
          if (performance.now() - t0 < 1000) requestAnimationFrame(tick); else resolve([...seen]);
        })();
      }, 150);
    }));
    expect(frames).toEqual(['—|']);
  });

  test('error to valid: the numbers come back and settle on the right value', async ({ page }) => {
    await open(page);
    await t(page, 'bill-input').fill('abc');
    await expect(res(page, 'each')).toHaveText('—');
    await t(page, 'bill-input').fill('100');
    await expect(res(page, 'each')).toHaveText('$127.74', { timeout: 3000 });
    await expect(t(page, 'bill-message')).toHaveText('');
    await expect(t(page, 'bill-input')).not.toHaveAttribute('aria-invalid', 'true');
  });

  test('repeated shakes never stack: the box never strays further than one shake and ends exactly home', async ({ page }) => {
    test.setTimeout(60000); // ten real keystrokes are slow on a busy machine
    await open(page);
    await page.waitForTimeout(900);
    const bill = t(page, 'bill-input');
    const home = await bill.boundingBox();
    await bill.click();
    const track = page.evaluate((homeX) => new Promise((resolve) => {
      const el = document.getElementById('bill');
      const x0 = homeX, y0 = el.getBoundingClientRect().top;
      let maxDx = 0, maxDy = 0, doneAt = null;
      // Sample until the last key has landed plus 800 ms (more than one 360 ms shake), however
      // slowly a busy machine delivers the keystrokes, instead of for a fixed wall-clock window.
      (function tick() {
        const r = el.getBoundingClientRect();
        maxDx = Math.max(maxDx, Math.abs(r.left - x0)); maxDy = Math.max(maxDy, Math.abs(r.top - y0));
        if (doneAt === null && el.value.length >= 10) doneAt = performance.now();
        if (doneAt === null || performance.now() - doneAt < 800) requestAnimationFrame(tick);
        else resolve({ maxDx, maxDy });
      })();
    }), home.x);
    for (const ch of 'zzzzzzzzzz') await page.keyboard.type(ch, { delay: 25 });
    const m = await track;
    expect(m.maxDx).toBeGreaterThan(1);   // it did shake
    expect(m.maxDx).toBeLessThanOrEqual(8); // one shake's reach (7 px), not a stack
    expect(m.maxDy).toBe(0);
    await page.waitForTimeout(600);
    expect(await bill.boundingBox()).toEqual(home);
    await expect(bill).toHaveValue('zzzzzzzzzz');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });

  test('$0.01 and $216,500.00 show in full on one line, and rolling between them lands exactly', async ({ page }) => {
    await open(page);
    await t(page, 'bill-input').fill('100000');
    await t(page, 'tip-custom').fill('100');
    await expect(res(page, 'each')).toHaveText('$216,500.00', { timeout: 3000 });
    await t(page, 'tip-custom').fill('0');
    await t(page, 'bill-input').fill('0.01');
    for (const [k, v] of [['tax', '$0.00'], ['tip', '$0.00'], ['total', '$0.01'], ['each', '$0.01'], ['extra', '$0.00']]) {
      await expect(res(page, k)).toHaveText(v, { timeout: 3000 });
    }
    const lines = await page.evaluate(() => [...document.querySelectorAll('dd')].map((d) => d.getClientRects().length === 1 && d.getBoundingClientRect().height < parseFloat(getComputedStyle(d).lineHeight) * 1.5));
    expect(lines).toEqual([true, true, true, true, true]);
  });

  test('display figures are tabular: every digit is the same width in the hero number', async ({ page }) => {
    await open(page);
    const widths = await page.evaluate(() => {
      const dd = document.querySelector('[data-testid="result-each"]');
      const probe = document.createElement('span');
      dd.appendChild(probe);
      const w = '0123456789'.split('').map((c) => { probe.textContent = c.repeat(8); return probe.getBoundingClientRect().width; });
      probe.remove();
      return { w, fv: getComputedStyle(dd).fontVariantNumeric };
    });
    expect(widths.fv).toContain('tabular-nums');
    for (const w of widths.w) expect(Math.abs(w - widths.w[0])).toBeLessThan(0.5);
  });

  test('the load ease really runs once: the body starts moved or faded and comes to rest', async ({ page }) => {
    watchErrors(page);
    await page.addInitScript(() => {
      window.__loadFrames = [];
      document.addEventListener('DOMContentLoaded', () => {
        const c = document.querySelector('main.calc');
        const t0 = performance.now();
        (function tick() {
          const s = getComputedStyle(c);
          window.__loadFrames.push({ o: Number(s.opacity), tr: s.transform });
          if (performance.now() - t0 < 1200) requestAnimationFrame(tick);
        })();
      });
    });
    await page.goto('./');
    await page.waitForTimeout(1400);
    const f = await page.evaluate(() => window.__loadFrames);
    expect(f.some((x) => x.o < 0.9 || (x.tr !== 'none' && x.tr !== 'matrix(1, 0, 0, 1, 0, 0)'))).toBe(true);
    const last = f[f.length - 1];
    expect(last.o).toBe(1);
    expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(last.tr);
    // and it does not run again when the user types
    await t(page, 'bill-input').fill('5');
    expect(await page.locator('main.calc').evaluate((e) => e.style.opacity + '|' + e.style.transform)).toBe('|');
  });
});

test.describe('tester: anime.js blocked by the network', () => {
  test('everything still works with instant updates, no shake, no fade, no script errors', async ({ page }) => {
    await open(page, { blockAnime: true, allow: /Failed to load resource|ERR_FAILED/ });
    expect(await page.evaluate(() => typeof window.anime)).toBe('undefined');
    expect(await page.locator('main.calc').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
    await t(page, 'people-input').fill('4');
    await t(page, 'tip-20').click();
    const r = await sample(page, "fire('bill', '100')", 300);
    expect(r.out.each).toEqual(['$32.48']); // instant: no in-between numbers at all
    expect(r.settledAt).toBe(0);
    await t(page, 'tip-20').click();
    await expect(res(page, 'each')).toHaveText('$32.48');
    await expect(t(page, 'tip-20')).toHaveAttribute('aria-pressed', 'true');
    await t(page, 'bill-input').fill('abc');
    await expect(t(page, 'bill-message')).toHaveText('Enter a number, like 45.50');
    expect(await t(page, 'bill-input').evaluate((e) => e.style.transform)).toBe('');
    for (const k of KEYS) await expect(res(page, k)).toHaveText('—');
  });
});

test.describe('tester: reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('first frame is already at rest, the roll has no in-between numbers, and a bad box never moves', async ({ page }) => {
    watchErrors(page);
    await page.addInitScript(() => {
      window.__first = null;
      document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(() => {
        const s = getComputedStyle(document.querySelector('main.calc'));
        window.__first = { o: s.opacity, tr: s.transform };
      }));
    });
    await page.goto('./');
    await page.waitForFunction(() => window.__first !== null);
    expect(await page.evaluate(() => window.__first)).toEqual({ o: '1', tr: 'none' });
    const r = await sample(page, "fire('bill', '4321.09')", 300);
    for (const k of KEYS) expect(r.out[k].length, k).toBe(1);
    expect(r.settledAt).toBe(0);
    const moved = await page.evaluate(() => new Promise((resolve) => {
      const el = document.getElementById('bill');
      const x0 = el.getBoundingClientRect().left;
      let max = 0;
      for (const v of ['a', 'ab', 'abc']) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
      const t0 = performance.now();
      (function tick() {
        max = Math.max(max, Math.abs(el.getBoundingClientRect().left - x0));
        if (performance.now() - t0 < 500) requestAnimationFrame(tick); else resolve({ max, anims: document.getAnimations().length });
      })();
    }));
    expect(moved).toEqual({ max: 0, anims: 0 });
    // pressing a key is instant too: no transition on it
    const btn = t(page, 'tip-15');
    const box = await btn.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    const during = await page.evaluate(() => document.getAnimations().length);
    await page.mouse.up();
    expect(during).toBe(0);
  });
});

test.describe('tester: layout with every message showing', () => {
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    test(`at ${w} px: labels, boxes, keys, messages and the panel never overlap; text stays inside the body`, async ({ page }) => {
      await open(page);
      await page.setViewportSize({ width: w, height: h });
      await t(page, 'bill-input').fill('1000001');   // longest bill message
      await t(page, 'tip-custom').fill('101');
      await t(page, 'people-input').fill('2.5');
      for (const m of ['bill', 'tip', 'people']) await expect(t(page, m + '-message')).not.toHaveText('');
      await page.waitForTimeout(900);
      const g = await page.evaluate(() => {
        const sel = ['label[for="bill"]', '#bill', '#bill-message', 'legend', '.tip-buttons', 'label[for="tip-custom"]', '#tip-custom', '#tip-message',
          'label[for="people"]', '#people', '#people-message', 'section.results'];
        const body = document.querySelector('main.calc').getBoundingClientRect();
        const rects = sel.map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { s, l: r.left, t: r.top, r: r.right, b: r.bottom }; });
        return { rects, body: { l: body.left, r: body.right }, sw: document.documentElement.scrollWidth, iw: innerWidth };
      });
      expect(g.sw).toBeLessThanOrEqual(g.iw);
      for (const a of g.rects) {
        expect(a.l, a.s).toBeGreaterThanOrEqual(g.body.l);
        expect(a.r, a.s).toBeLessThanOrEqual(g.body.r);
      }
      for (let i = 0; i < g.rects.length; i++) {
        for (let j = i + 1; j < g.rects.length; j++) {
          const a = g.rects[i], b = g.rects[j];
          const hit = a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
          expect(hit, `${a.s} overlaps ${b.s}`).toBe(false);
        }
      }
    });
  }
});
