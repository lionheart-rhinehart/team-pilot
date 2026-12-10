// Tip & split maths and input rules. No page code: pure functions only.
// All money is whole cents (integers). Tip percent is held as hundredths of a
// percent (12.5% -> 1250) so every step is integer arithmetic.
//
// Loading: a plain <script src="src/calc.js"> sets the global `TipCalc`;
// Node (CommonJS) gets the same object from require().
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  } else {
    root.TipCalc = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TAX_BASIS_POINTS = 825; // 8.25% of 10,000
  var MAX_BILL_CENTS = 10000000; // $100,000.00
  var MAX_TIP_HUNDREDTHS = 10000; // 100.00%
  var MAX_PEOPLE = 100;

  // Integer division helpers. Inputs are whole numbers well below 2^53.
  function floorDiv(n, d) {
    return (n - (n % d)) / d;
  }
  // n / d rounded to nearest, halves up (n >= 0, d > 0).
  function roundHalfUpDiv(n, d) {
    return floorDiv(2 * n + d, 2 * d);
  }
  function ceilDiv(n, d) {
    return floorDiv(n + d - 1, d);
  }

  function taxCents(billCents) {
    return roundHalfUpDiv(billCents * TAX_BASIS_POINTS, 10000);
  }

  // hundredths of a percent / 10,000 = the fraction (2000 -> 0.20)
  function tipCents(baseCents, tipHundredths) {
    return roundHalfUpDiv(baseCents * tipHundredths, 10000);
  }

  // All inputs are validated whole numbers: billCents, tipHundredths, people.
  function calculate(billCents, tipHundredths, people) {
    var tax = taxCents(billCents);
    var tip = tipCents(billCents + tax, tipHundredths);
    var total = billCents + tax + tip;
    var eachPays = ceilDiv(total, people);
    return {
      taxCents: tax,
      tipCents: tip,
      totalCents: total,
      eachPaysCents: eachPays,
      extraCents: eachPays * people - total
    };
  }

  // ---- input rules: text -> { ok: true, ... } or { ok: false, message } ----

  function fail(message) {
    return { ok: false, message: message };
  }

  // Splits an optionally negative plain decimal into parts, or returns null.
  // Accepts "45", "45.5", ".5", "5.", "-5". Rejects "$", ",", "e", "+", spaces.
  function splitDecimal(text) {
    var m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(text);
    if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) {
      return null;
    }
    var frac = m[3] || '';
    return {
      negative: m[1] === '-',
      intPart: m[2].replace(/^0+(?=\d)/, '') || '0',
      frac: frac.replace(/0+$/, ''), // for the cap checks only; place count uses fracRaw
      fracRaw: frac
    };
  }

  function isZero(p) {
    return p.intPart === '0' && p.frac === '';
  }

  // Checks run in this order: empty, not a number, zero/negative (or just
  // negative), above the maximum, too many decimal places.
  function parseBill(text) {
    var s = String(text == null ? '' : text).trim();
    if (s === '') return fail('Enter the bill amount');
    var p = splitDecimal(s);
    if (!p) return fail('Enter a number, like 45.50');
    if (p.negative || isZero(p)) return fail('Bill must be more than $0');
    var intNum = Number(p.intPart);
    if (p.intPart.length > 7 || intNum > 100000 || (intNum === 100000 && p.frac !== '')) {
      return fail('Bill must be $100,000 or less');
    }
    if (p.fracRaw.length > 2) return fail('Use dollars and cents, like 45.50');
    var cents = intNum * 100 + Number((p.fracRaw + '00').slice(0, 2));
    return { ok: true, cents: cents };
  }

  // Custom tip percent. Value is returned in hundredths of a percent.
  function parseTip(text) {
    var s = String(text == null ? '' : text).trim();
    var msgNumber = 'Enter a tip percent, like 18';
    if (s === '') return fail(msgNumber);
    var p = splitDecimal(s);
    if (!p) return fail(msgNumber);
    if (p.negative && !isZero(p)) return fail("Tip can't be negative");
    var intNum = Number(p.intPart.length > 7 ? '9999999' : p.intPart);
    if (intNum > 100 || (intNum === 100 && p.frac !== '')) {
      return fail('Tip must be 100% or less');
    }
    if (p.fracRaw.length > 2) return fail('Use up to 2 decimal places, like 12.5');
    return { ok: true, hundredths: intNum * 100 + Number((p.fracRaw + '00').slice(0, 2)) };
  }

  // Whole numbers only: "3.0" and "2.5" are both "not a whole number".
  function parsePeople(text) {
    var s = String(text == null ? '' : text).trim();
    if (s === '') return fail('Enter the number of people');
    if (!/^-?\d+$/.test(s)) return fail('People must be a whole number');
    var negative = s.charAt(0) === '-';
    var digits = s.replace(/^-/, '').replace(/^0+(?=\d)/, '');
    if (negative || digits === '0') return fail('Enter at least 1 person');
    if (digits.length > 3 || Number(digits) > MAX_PEOPLE) {
      return fail('People must be 100 or fewer');
    }
    return { ok: true, people: Number(digits) };
  }

  return {
    TAX_BASIS_POINTS: TAX_BASIS_POINTS,
    MAX_BILL_CENTS: MAX_BILL_CENTS,
    MAX_TIP_HUNDREDTHS: MAX_TIP_HUNDREDTHS,
    MAX_PEOPLE: MAX_PEOPLE,
    taxCents: taxCents,
    tipCents: tipCents,
    calculate: calculate,
    parseBill: parseBill,
    parseTip: parseTip,
    parsePeople: parsePeople
  };
});
