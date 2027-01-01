'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseBill, parseTip, calculate } = require('../../src/calc.js');

for (const [field, parse, text, message] of [
  ['bill', parseBill, '45.500', 'Use dollars and cents, like 45.50'],
  ['custom tip', parseTip, '12.500', 'Use up to 2 decimal places, like 12.5'],
]) {
  test(`${field}: a typed third decimal place is invalid even when it is zero`, () => {
    assert.deepEqual(parse(text), { ok: false, message });
  });
}

test('near the bill cap, two-decimal tips and uneven splits match integer division', () => {
  const nearest = n => n / 10000n + (n % 10000n >= 5000n ? 1n : 0n);
  for (const bill of [9999998n, 9999999n, 10000000n]) {
    for (const rate of [1n, 1251n, 9999n, 10000n]) {
      for (const people of [1n, 7n, 97n, 100n]) {
        const tax = nearest(bill * 825n), tip = nearest((bill + tax) * rate);
        const total = bill + tax + tip, each = total / people + BigInt(total % people !== 0n);
        assert.deepEqual(calculate(Number(bill), Number(rate), Number(people)), {
          taxCents: Number(tax), tipCents: Number(tip), totalCents: Number(total),
          eachPaysCents: Number(each), extraCents: Number(each * people - total),
        });
      }
    }
  }
});
