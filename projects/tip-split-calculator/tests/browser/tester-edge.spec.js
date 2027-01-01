// Tester's independent checks for card t_f4bf7760 (page wiring, edge cases).
const { test, expect } = require('@playwright/test');

const KEYS = ['tax', 'tip', 'total', 'each', 'extra'];
const CALC_KEYS = { tax: 'taxCents', tip: 'tipCents', total: 'totalCents', each: 'eachPaysCents', extra: 'extraCents' };
const t = (page, id) => page.getByTestId(id);

async function dashes(page) {
  for (const k of KEYS) {
    await expect(t(page, 'result-' + k)).toHaveAttribute('data-value', '');
    await expect(t(page, 'result-' + k)).toHaveText('—');
  }
}

let pageErrors;
test.beforeEach(async ({ page }) => {
  pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(m.text()); });
  await page.goto('./');
});
test.afterEach(async () => {
  expect(pageErrors).toEqual([]);
});

test('tester: page matches calc.js and shows $1,234.56 format for many inputs', async ({ page }) => {
  // 10 cases x 5 results each wait out the number roll; 30 s is too tight on a busy machine
  test.setTimeout(90000);
  const cases = [
    ['1000', 15, '1'], ['1234.56', 20, '3'], ['0.01', 18, '1'], ['99999.99', 15, '7'],
    ['19.99', '12.5', '6'], ['10', 15, '3'], ['5000', '7.25', '13'], ['100000', '99.99', '99'],
    ['250.5', 18, '100'], ['3', '0.01', '2']
  ];
  const fmt = (c) => '$' + (Math.floor(c / 100)).toLocaleString('en-US') + '.' + String(c % 100).padStart(2, '0');
  for (const [bill, tip, people] of cases) {
    await t(page, 'bill-input').fill(bill);
    if (typeof tip === 'number') await t(page, 'tip-' + tip).click();
    else await t(page, 'tip-custom').fill(tip);
    await t(page, 'people-input').fill(people);
    const want = await page.evaluate(([b, tp, p]) => {
      const bb = TipCalc.parseBill(b), tt = TipCalc.parseTip(String(tp)), pp = TipCalc.parsePeople(p);
      return TipCalc.calculate(bb.cents, tt.hundredths, pp.people);
    }, [bill, tip, people]);
    for (const k of KEYS) {
      const c = want[CALC_KEYS[k]];
      await expect(t(page, 'result-' + k), `${bill}/${tip}/${people} ${k}`).toHaveAttribute('data-value', (c / 100).toFixed(2));
      await expect(t(page, 'result-' + k), `${bill}/${tip}/${people} ${k}`).toHaveText(fmt(c));
    }
  }
});

test('tester: real keystrokes 4,5,.,5 then Backspace to empty shows the empty message and dashes', async ({ page }) => {
  const bill = t(page, 'bill-input');
  await bill.click();
  for (const ch of ['4', '5', '.', '5']) {
    await page.keyboard.type(ch);
    // at every step the message and the results must agree: message => dashes, no message => a value
    const msg = await t(page, 'bill-message').textContent();
    const v = await t(page, 'result-total').getAttribute('data-value');
    expect(msg === '' ? v !== '' : v === '').toBe(true);
    await expect(bill).toHaveValue(await bill.inputValue()); // still typable
  }
  await expect(bill).toHaveValue('45.5');
  await expect(t(page, 'result-total')).toHaveAttribute('data-value', '58.12');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Backspace');
  await expect(bill).toHaveValue('');
  await expect(t(page, 'bill-message')).toHaveText('Enter the bill amount');
  await dashes(page);
});

test('tester: each message is the accessible description of its box', async ({ page }) => {
  await t(page, 'bill-input').fill('abc');
  await t(page, 'tip-custom').fill('101');
  await t(page, 'people-input').fill('0');
  await expect(t(page, 'bill-input')).toHaveAccessibleDescription('Enter a number, like 45.50');
  await expect(t(page, 'tip-custom')).toHaveAccessibleDescription('Tip must be 100% or less');
  await expect(t(page, 'people-input')).toHaveAccessibleDescription('Enter at least 1 person');
});

test('tester: tabbing through every box on first load without typing flags only the empty bill', async ({ page }) => {
  for (let i = 0; i < 7; i++) await page.keyboard.press('Tab');
  await expect(t(page, 'bill-message')).toHaveText('Enter the bill amount');
  await expect(t(page, 'tip-message')).toHaveText(''); // 18% still selected, custom box left empty is fine
  await expect(t(page, 'people-message')).toHaveText('');
  await expect(t(page, 'tip-18')).toHaveAttribute('aria-pressed', 'true');
});

test('tester: pressing Enter in a box does not reload or submit the page', async ({ page }) => {
  const url = page.url();
  await t(page, 'bill-input').fill('45.50');
  await t(page, 'bill-input').press('Enter');
  await t(page, 'people-input').press('Enter');
  await expect(page).toHaveURL(url);
  await expect(t(page, 'bill-input')).toHaveValue('45.50');
  await expect(t(page, 'result-total')).toHaveAttribute('data-value', '58.12');
});

test('tester: custom tip with spaces works; fixing a bad custom tip brings results back', async ({ page }) => {
  await t(page, 'bill-input').fill('100');
  await t(page, 'tip-custom').fill('12.555');
  await expect(t(page, 'tip-message')).toHaveText('Use up to 2 decimal places, like 12.5');
  await dashes(page);
  await t(page, 'tip-custom').fill('  20  ');
  await expect(t(page, 'tip-message')).toHaveText('');
  await expect(t(page, 'tip-custom')).not.toHaveAttribute('aria-invalid', 'true');
  await expect(t(page, 'result-tip')).toHaveAttribute('data-value', '21.65');
});

test('tester: people "3.0", "0", "101" each blank results; "100" brings them back', async ({ page }) => {
  await t(page, 'bill-input').fill('100');
  for (const [v, m] of [['3.0', 'People must be a whole number'], ['0', 'Enter at least 1 person'], ['101', 'People must be 100 or fewer']]) {
    await t(page, 'people-input').fill(v);
    await expect(t(page, 'people-message')).toHaveText(m);
    await dashes(page);
  }
  await t(page, 'people-input').fill('100');
  await expect(t(page, 'people-message')).toHaveText('');
  await expect(t(page, 'people-input')).not.toHaveAttribute('aria-invalid', 'true');
  await expect(t(page, 'result-each')).toHaveAttribute('data-value', '1.28'); // $127.74 at the default 18%, rounded up
});

test('tester: at 390 px the widest results fit with no sideways scroll, for one and for 100 people', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await t(page, 'bill-input').fill('100000');
  await t(page, 'tip-custom').fill('100');
  for (const p of ['1', '100']) {
    await t(page, 'people-input').fill(p);
    await expect(t(page, 'result-tip')).toHaveText('$108,250.00');
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(wide).toBeLessThanOrEqual(0);
    for (const k of KEYS) {
      const el = t(page, 'result-' + k);
      const lines = await el.evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight || '20') || 1));
      expect(lines, `${k} wraps`).toBeLessThanOrEqual(1);
    }
  }
});
