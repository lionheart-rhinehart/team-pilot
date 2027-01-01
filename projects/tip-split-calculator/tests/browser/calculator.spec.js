const { test, expect } = require('@playwright/test');

const KEYS = ['tax', 'tip', 'total', 'each', 'extra'];
const LABELS = { tax: 'Tax (8.25%)', tip: 'Tip', total: 'Total', each: 'Each person pays', extra: 'Extra collected' };

function ui(page) {
  const t = (id) => page.getByTestId(id);
  return {
    bill: t('bill-input'),
    custom: t('tip-custom'),
    people: t('people-input'),
    btn: (n) => t('tip-' + n),
    msg: { bill: t('bill-message'), tip: t('tip-message'), people: t('people-message') },
    res: (k) => t('result-' + k)
  };
}

async function expectDashes(page) {
  const u = ui(page);
  for (const k of KEYS) {
    await expect(u.res(k)).toHaveAttribute('data-value', '');
    await expect(u.res(k)).toHaveText('—');
  }
}

async function expectValues(page, values) {
  const u = ui(page);
  for (const k of KEYS) await expect(u.res(k)).toHaveAttribute('data-value', values[k]);
}

async function expectSelected(page, which) {
  const u = ui(page);
  for (const n of [15, 18, 20]) {
    await expect(u.btn(n)).toHaveAttribute('aria-pressed', String(n === which));
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test.describe('first load', () => {
  test('first-load state: empty bill, 18% selected, people 1, five dashes, no messages', async ({ page }) => {
    const u = ui(page);
    await expect(u.bill).toHaveValue('');
    await expect(u.custom).toHaveValue('');
    await expect(u.people).toHaveValue('1');
    await expectSelected(page, 18);
    await expectDashes(page);
    for (const m of ['bill', 'tip', 'people']) await expect(u.msg[m]).toHaveText('');
  });

  test('results panel shows the five labels', async ({ page }) => {
    for (const k of KEYS) {
      await expect(page.locator('dt', { hasText: LABELS[k] }).first()).toBeVisible();
    }
    await expect(page.getByText('Tax (8.25%)', { exact: true })).toBeVisible();
  });

  test('every input has a visible label and is tied to its message', async ({ page }) => {
    const u = ui(page);
    await expect(page.getByLabel('Bill before tax ($)')).toHaveCount(1);
    await expect(page.getByLabel('Custom tip (%)')).toHaveCount(1);
    await expect(page.getByLabel('Number of people')).toHaveCount(1);
    await expect(u.bill).toHaveAttribute('aria-describedby', 'bill-message');
    await expect(u.custom).toHaveAttribute('aria-describedby', 'tip-message');
    await expect(u.people).toHaveAttribute('aria-describedby', 'people-message');
    for (const m of ['bill', 'tip', 'people']) await expect(u.msg[m]).toHaveAttribute('aria-live', 'polite');
  });
});

test.describe('calculating', () => {
  test('$100.00 / 20% / 4 people gives tax 8.25, tip 21.65, total 129.90, each 32.48, extra 0.02', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('100.00');
    await u.btn(20).click();
    await u.people.fill('4');
    await expectValues(page, { tax: '8.25', tip: '21.65', total: '129.90', each: '32.48', extra: '0.02' });
    await expect(u.res('each')).toHaveText('$32.48');
    await expect(u.res('total')).toHaveText('$129.90');
  });

  test('$100,000 / custom 100% / 100 people shows $216,500.00 and $2,165.00', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('100000');
    await u.custom.fill('100');
    await u.people.fill('100');
    await expect(u.res('total')).toHaveText('$216,500.00');
    await expect(u.res('each')).toHaveText('$2,165.00');
    await expectValues(page, { tax: '8250.00', tip: '108250.00', total: '216500.00', each: '2165.00', extra: '0.00' });
  });

  test('default 18% applies with no button pressed: $45.50 / 2 people', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('45.50');
    await u.people.fill('2');
    await expectValues(page, { tax: '3.75', tip: '8.87', total: '58.12', each: '29.06', extra: '0.00' });
  });

  test('results update while typing, with no calculate button', async ({ page }) => {
    const u = ui(page);
    await u.bill.pressSequentially('45', { delay: 20 });
    await expect(u.res('total')).toHaveAttribute('data-value', '57.48'); // $45.00 at 18%
    await expect(page.getByRole('button', { name: /calculate/i })).toHaveCount(0);
  });

  test('typing a bill one character at a time settles correctly at 45.5', async ({ page }) => {
    const u = ui(page);
    for (const text of ['4', '45', '45.', '45.5']) {
      await u.bill.fill(text);
      if (text === '45.') {
        // either a result or the not-a-number message is allowed here
        const msg = await u.msg.bill.textContent();
        expect(['', 'Enter a number, like 45.50']).toContain(msg);
      }
    }
    await expect(u.msg.bill).toHaveText('');
    await expect(u.res('tax')).toHaveAttribute('data-value', '3.75');
    await expect(u.res('total')).toHaveAttribute('data-value', '58.12');
  });

  test('pasted "  45.50  " with spaces works', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('  45.50  ');
    await expect(u.msg.bill).toHaveText('');
    await expect(u.res('tax')).toHaveAttribute('data-value', '3.75');
  });

  test('boundaries: bill 100000 works, people 100 works, people "3.0" is rejected', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('100000');
    await expect(u.msg.bill).toHaveText('');
    await expect(u.res('total')).not.toHaveAttribute('data-value', '');
    await u.people.fill('100');
    await expect(u.msg.people).toHaveText('');
    await u.people.fill('3.0');
    await expect(u.msg.people).toHaveText('People must be a whole number');
  });
});

test.describe('messages: one test per rule in the PLAN.md table', () => {
  const rules = [
    ['bill', 'empty', '', 'Enter the bill amount'],
    ['bill', 'not a number', 'abc', 'Enter a number, like 45.50'],
    ['bill', 'zero', '0', 'Bill must be more than $0'],
    ['bill', 'negative', '-5', 'Bill must be more than $0'],
    ['bill', 'more than 2 decimal places', '45.505', 'Use dollars and cents, like 45.50'],
    ['bill', 'above $100,000', '100000.01', 'Bill must be $100,000 or less'],
    ['tip', 'not a number', 'abc', 'Enter a tip percent, like 18'],
    ['tip', 'empty custom box with no button selected', '', 'Enter a tip percent, like 18'],
    ['tip', 'negative', '-1', "Tip can't be negative"],
    ['tip', 'above 100', '101', 'Tip must be 100% or less'],
    ['tip', 'more than 2 decimal places', '12.555', 'Use up to 2 decimal places, like 12.5'],
    ['people', 'empty', '', 'Enter the number of people'],
    ['people', 'not a whole number', '2.5', 'People must be a whole number'],
    ['people', 'below 1', '0', 'Enter at least 1 person'],
    ['people', 'above 100', '101', 'People must be 100 or fewer']
  ];

  for (const [box, rule, text, message] of rules) {
    test(`${box} box, ${rule}: shows "${message}" next to the ${box} box and five dashes`, async ({ page }) => {
      const u = ui(page);
      // start from a fully valid state so the dashes prove the blanking
      await u.bill.fill('50');
      await expect(u.res('total')).not.toHaveAttribute('data-value', '');

      if (box === 'bill') await u.bill.fill(text);
      if (box === 'people') await u.people.fill(text);
      if (box === 'tip') {
        if (text === '') {
          await u.custom.fill('18');
          await u.custom.fill('');
        } else {
          await u.custom.fill(text);
        }
      }

      await expect(u.msg[box]).toHaveText(message);
      for (const other of ['bill', 'tip', 'people'].filter((b) => b !== box)) {
        await expect(u.msg[other]).toHaveText('');
      }
      await expectDashes(page);
      const input = { bill: u.bill, tip: u.custom, people: u.people }[box];
      await expect(input).toHaveAttribute('aria-invalid', 'true');
    });
  }

  test('a bad box is only flagged after typing or leaving it, not on load', async ({ page }) => {
    const u = ui(page);
    for (const m of ['bill', 'tip', 'people']) await expect(u.msg[m]).toHaveText('');
    await u.bill.focus();
    await expect(u.msg.bill).toHaveText('');
    await u.people.focus(); // leaves the bill box
    await expect(u.msg.bill).toHaveText('Enter the bill amount');
  });

  test('pasting "$45.50" or "1,250.00" shows the not-a-number message', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('$45.50');
    await expect(u.msg.bill).toHaveText('Enter a number, like 45.50');
    await u.bill.fill('1,250.00');
    await expect(u.msg.bill).toHaveText('Enter a number, like 45.50');
    await expectDashes(page);
  });

  test('clearing the bill after a valid result goes back to dashes with the empty message', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('45.50');
    await expect(u.res('total')).toHaveAttribute('data-value', '58.12');
    await u.bill.fill('');
    await expect(u.msg.bill).toHaveText('Enter the bill amount');
    await expectDashes(page);
  });

  test('two boxes bad at once show both messages; fixing one leaves the other', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('abc');
    await u.people.fill('0');
    await expect(u.msg.bill).toHaveText('Enter a number, like 45.50');
    await expect(u.msg.people).toHaveText('Enter at least 1 person');
    await u.bill.fill('45.50');
    await expect(u.msg.bill).toHaveText('');
    await expect(u.msg.people).toHaveText('Enter at least 1 person');
    await expectDashes(page);
    await u.people.fill('2');
    await expect(u.msg.people).toHaveText('');
    await expect(u.res('each')).toHaveAttribute('data-value', '29.06');
  });
});

test.describe('tip buttons and custom box', () => {
  test('pressing a tip button clears the custom box and selects the button', async ({ page }) => {
    const u = ui(page);
    await u.custom.fill('12.5');
    await expectSelected(page, null);
    await u.btn(15).click();
    await expect(u.custom).toHaveValue('');
    await expectSelected(page, 15);
  });

  test('typing in the custom box unselects the buttons and uses the custom value', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('100');
    await expect(u.res('tip')).toHaveAttribute('data-value', '19.49'); // 18%
    await u.custom.fill('10');
    await expectSelected(page, null);
    await expect(u.res('tip')).toHaveAttribute('data-value', '10.83'); // 10% of 108.25
  });

  test('clearing the custom box leaves no tip selected, with a message, until a button is pressed', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('100');
    await u.custom.fill('10');
    await u.custom.fill('');
    await expectSelected(page, null);
    await expect(u.msg.tip).toHaveText('Enter a tip percent, like 18');
    await expectDashes(page);
    await u.btn(20).click();
    await expect(u.msg.tip).toHaveText('');
    await expect(u.res('tip')).toHaveAttribute('data-value', '21.65');
  });

  test('pressing the same tip button twice keeps it selected', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('100');
    await u.btn(20).click();
    await u.btn(20).click();
    await expectSelected(page, 20);
    await expect(u.res('tip')).toHaveAttribute('data-value', '21.65');
  });

  test('pressing a button while the custom box holds a bad value clears the message and brings results back', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('100');
    await u.custom.fill('abc');
    await expect(u.msg.tip).toHaveText('Enter a tip percent, like 18');
    await expectDashes(page);
    await u.btn(15).click();
    await expect(u.msg.tip).toHaveText('');
    await expect(u.custom).toHaveValue('');
    await expect(u.res('tip')).toHaveAttribute('data-value', '16.24');
  });

  test('custom 0% is allowed', async ({ page }) => {
    const u = ui(page);
    await u.bill.fill('33.33');
    await u.custom.fill('0');
    await u.people.fill('7');
    await expect(u.msg.tip).toHaveText('');
    await expectValues(page, { tax: '2.75', tip: '0.00', total: '36.08', each: '5.16', extra: '0.04' });
  });
});

test.describe('layout and keyboard', () => {
  test('a very large result fits the panel at 390 px wide', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const u = ui(page);
    await u.bill.fill('100000');
    await u.custom.fill('100');
    await u.people.fill('1');
    await expect(u.res('total')).toHaveText('$216,500.00');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
    const panel = await page.locator('.results').boundingBox();
    for (const k of KEYS) {
      const box = await u.res(k).boundingBox();
      expect(box.x + box.width).toBeLessThanOrEqual(panel.x + panel.width + 0.5);
    }
  });

  test('keyboard only: Tab order is bill, 15, 18, 20, custom, people; Enter and Space press a tip button', async ({ page }) => {
    const u = ui(page);
    await page.keyboard.press('Tab');
    await expect(u.bill).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(u.btn(15)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(u.btn(18)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(u.btn(20)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(u.custom).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(u.people).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(u.btn(20)).toBeFocused();
    await page.keyboard.press('Enter');
    await expectSelected(page, 20);
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Space');
    await expectSelected(page, 18);
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Space');
    await expectSelected(page, 15);
  });
});

test('no outside requests: the page only talks to the server it came from', async ({ page, baseURL }) => {
  const origin = new URL(baseURL).origin;
  const seen = [];
  page.on('request', (r) => seen.push(r.url()));
  await page.goto('./');
  const u = ui(page);
  await u.bill.fill('45.50');
  await u.btn(20).click();
  await page.waitForLoadState('networkidle');
  expect(seen.length).toBeGreaterThan(0);
  const outside = seen.filter((url) => !url.startsWith(origin + '/') && !url.startsWith('data:'));
  expect(outside).toEqual([]);
});

test('page paths are relative (no leading slash, no other websites)', async ({ page }) => {
  const refs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('[src], [href]')).map((e) => e.getAttribute('src') || e.getAttribute('href'))
  );
  expect(refs.length).toBeGreaterThan(0);
  for (const r of refs) expect(r).toMatch(/^(?![a-z]+:|\/)/i);
});
