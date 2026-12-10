'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const calc = require('../../src/calc.js');

// [bill, tipText, people, tax, tip, total, eachPays, extra] all in cents
const examples = [
  ['$100.00, 20%, 3 people', 10000, 2000, 3, 825, 2165, 12990, 4330, 0],
  ['$100.00, 20%, 4 people', 10000, 2000, 4, 825, 2165, 12990, 3248, 2],
  ['$45.50, 18%, 2 people', 4550, 1800, 2, 375, 887, 5812, 2906, 0],
  ['$10.00, 15%, 3 people', 1000, 1500, 3, 83, 162, 1245, 415, 0],
  ['$33.33, 0%, 7 people', 3333, 0, 7, 275, 0, 3608, 516, 4],
  ['$19.99, 12.5%, 6 people', 1999, 1250, 6, 165, 271, 2435, 406, 1],
  ['$0.01, 20%, 1 person', 1, 2000, 1, 0, 0, 1, 1, 0],
  ['$100,000.00, 100%, 100 people', 10000000, 10000, 100, 825000, 10825000, 21650000, 216500, 0]
];

describe('worked examples', () => {
  for (const [name, bill, tipH, people, tax, tip, total, each, extra] of examples) {
    test(name, () => {
      assert.deepEqual(calc.calculate(bill, tipH, people), {
        taxCents: tax,
        tipCents: tip,
        totalCents: total,
        eachPaysCents: each,
        extraCents: extra
      });
    });
  }
});

describe('rounding', () => {
  test('tax exactly half a cent rounds up ($2.00 -> 16.5 cents -> 17)', () => {
    assert.equal(calc.taxCents(200), 17);
    assert.equal(calc.taxCents(600), 50); // 49.5 -> 50
  });
  test('tax just under half a cent rounds down ($0.04 -> 0.33 cents)', () => {
    assert.equal(calc.taxCents(4), 0);
  });
  test('tip exactly half a cent rounds up (1 cent x 50% = 0.5 -> 1)', () => {
    assert.equal(calc.tipCents(1, 5000), 1);
  });
  test('12.5% of $21.64 is $2.71 (270.5 cents rounds up, no float error)', () => {
    assert.equal(calc.tipCents(2164, 1250), 271);
  });
  test('float-trap cases are exact', () => {
    // 1.15 * 100 style traps: 4.35 base at 10% = 43.5 cents -> 44
    assert.equal(calc.tipCents(435, 1000), 44);
    assert.equal(calc.tipCents(145, 1000), 15); // 14.5 -> 15
  });
  test('each pays is rounded up, never down', () => {
    const r = calc.calculate(10000, 2000, 4);
    assert.ok(r.eachPaysCents * 4 >= r.totalCents);
    assert.equal(r.eachPaysCents, 3248);
  });
  test('results are always whole numbers', () => {
    for (let bill = 1; bill <= 500; bill += 7) {
      for (const tip of [0, 1, 1250, 1800, 2555, 10000]) {
        for (const people of [1, 3, 7, 100]) {
          const r = calc.calculate(bill, tip, people);
          for (const v of Object.values(r)) assert.ok(Number.isInteger(v));
          assert.equal(r.totalCents, bill + r.taxCents + r.tipCents);
          assert.ok(r.extraCents >= 0 && r.extraCents < people);
        }
      }
    }
  });
});

function bill(text) { return calc.parseBill(text); }
function tip(text) { return calc.parseTip(text); }
function people(text) { return calc.parsePeople(text); }
function msg(r, expected) {
  assert.equal(r.ok, false);
  assert.equal(r.message, expected);
}

describe('bill input rules', () => {
  test('empty -> Enter the bill amount', () => {
    msg(bill(''), 'Enter the bill amount');
    msg(bill('   '), 'Enter the bill amount');
  });
  test('not a number -> Enter a number, like 45.50', () => {
    for (const t of ['abc', '1e3', '$45.50', '1,250.00', '4 5', '+5', '.', '-', '--5', '1.2.3']) {
      msg(bill(t), 'Enter a number, like 45.50');
    }
  });
  test('zero or negative -> Bill must be more than $0', () => {
    for (const t of ['0', '0.00', '-5', '-0', '-0.50', '000']) {
      msg(bill(t), 'Bill must be more than $0');
    }
  });
  test('more than 2 decimal places -> Use dollars and cents, like 45.50', () => {
    msg(bill('12.345'), 'Use dollars and cents, like 45.50');
    msg(bill('0.001'), 'Use dollars and cents, like 45.50');
  });
  test('above $100,000 -> Bill must be $100,000 or less', () => {
    msg(bill('100000.01'), 'Bill must be $100,000 or less');
    msg(bill('100001'), 'Bill must be $100,000 or less');
    msg(bill('99999999999999999999'), 'Bill must be $100,000 or less');
  });
  test('valid values become whole cents', () => {
    assert.deepEqual(bill('100000'), { ok: true, cents: 10000000 });
    assert.deepEqual(bill('100000.00'), { ok: true, cents: 10000000 });
    assert.deepEqual(bill('0.01'), { ok: true, cents: 1 });
    assert.deepEqual(bill('45.5'), { ok: true, cents: 4550 });
    assert.deepEqual(bill('.5'), { ok: true, cents: 50 });
    assert.deepEqual(bill('45.50'), { ok: true, cents: 4550 });
    assert.deepEqual(bill('  45.50  '), { ok: true, cents: 4550 });
    assert.deepEqual(bill('19.99'), { ok: true, cents: 1999 });
    assert.deepEqual(bill('45.500'), { ok: true, cents: 4550 });
  });
});

describe('custom tip input rules', () => {
  test('empty -> Enter a tip percent, like 18', () => {
    msg(tip(''), 'Enter a tip percent, like 18');
    msg(tip('  '), 'Enter a tip percent, like 18');
  });
  test('not a number -> Enter a tip percent, like 18', () => {
    for (const t of ['abc', '18%', '1e1', '1,5']) msg(tip(t), 'Enter a tip percent, like 18');
  });
  test("negative -> Tip can't be negative", () => {
    msg(tip('-1'), "Tip can't be negative");
    msg(tip('-0.5'), "Tip can't be negative");
  });
  test('above 100 -> Tip must be 100% or less', () => {
    msg(tip('100.01'), 'Tip must be 100% or less');
    msg(tip('101'), 'Tip must be 100% or less');
  });
  test('more than 2 decimal places -> Use up to 2 decimal places, like 12.5', () => {
    msg(tip('12.555'), 'Use up to 2 decimal places, like 12.5');
  });
  test('valid values become hundredths of a percent', () => {
    assert.deepEqual(tip('0'), { ok: true, hundredths: 0 });
    assert.deepEqual(tip('100'), { ok: true, hundredths: 10000 });
    assert.deepEqual(tip('12.5'), { ok: true, hundredths: 1250 });
    assert.deepEqual(tip('18'), { ok: true, hundredths: 1800 });
    assert.deepEqual(tip(' 0.05 '), { ok: true, hundredths: 5 });
    assert.deepEqual(tip('12.50'), { ok: true, hundredths: 1250 });
  });
});

describe('people input rules', () => {
  test('empty -> Enter the number of people', () => {
    msg(people(''), 'Enter the number of people');
    msg(people('   '), 'Enter the number of people');
  });
  test('not a whole number -> People must be a whole number', () => {
    for (const t of ['2.5', '3.0', 'abc', '1e1', '+2']) {
      msg(people(t), 'People must be a whole number');
    }
  });
  test('below 1 -> Enter at least 1 person', () => {
    for (const t of ['0', '-2', '-0']) msg(people(t), 'Enter at least 1 person');
  });
  test('above 100 -> People must be 100 or fewer', () => {
    msg(people('101'), 'People must be 100 or fewer');
    msg(people('99999999999999999999'), 'People must be 100 or fewer');
  });
  test('valid values', () => {
    assert.deepEqual(people('1'), { ok: true, people: 1 });
    assert.deepEqual(people('100'), { ok: true, people: 100 });
    assert.deepEqual(people(' 4 '), { ok: true, people: 4 });
  });
});

describe('end to end: typed text to results', () => {
  test('"100", "20", "4" gives the $32.48 row', () => {
    const b = bill('100'), t = tip('20'), p = people('4');
    const r = calc.calculate(b.cents, t.hundredths, p.people);
    assert.equal(r.eachPaysCents, 3248);
    assert.equal(r.extraCents, 2);
  });
});
