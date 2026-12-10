// Wires the page to TipCalc. All maths and input rules live in calc.js.
(function () {
  'use strict';

  var billEl = document.getElementById('bill');
  var customEl = document.getElementById('tip-custom');
  var peopleEl = document.getElementById('people');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-tip]'));
  var messages = {
    bill: document.getElementById('bill-message'),
    tip: document.getElementById('tip-message'),
    people: document.getElementById('people-message')
  };
  var results = {
    tax: document.querySelector('[data-testid="result-tax"]'),
    tip: document.querySelector('[data-testid="result-tip"]'),
    total: document.querySelector('[data-testid="result-total"]'),
    each: document.querySelector('[data-testid="result-each"]'),
    extra: document.querySelector('[data-testid="result-extra"]')
  };

  var selectedTip = 18; // percent of a button, or null when the custom box is in use
  var touched = { bill: false, tip: false, people: false };

  function dollars(cents) {
    var whole = Math.floor(cents / 100);
    var rest = String(cents % 100);
    if (rest.length < 2) rest = '0' + rest;
    return { plain: whole + '.' + rest, shown: '$' + String(whole).replace(/\B(?=(\d{3})+$)/g, ',') + '.' + rest };
  }

  function setResult(key, cents) {
    var el = results[key];
    if (cents === null) {
      el.setAttribute('data-value', '');
      el.textContent = '—';
    } else {
      var d = dollars(cents);
      el.setAttribute('data-value', d.plain);
      el.textContent = d.shown;
    }
  }

  function showMessage(key, inputEl, text) {
    messages[key].textContent = text || '';
    if (text) inputEl.setAttribute('aria-invalid', 'true');
    else inputEl.removeAttribute('aria-invalid');
  }

  function update() {
    var bill = TipCalc.parseBill(billEl.value);
    var people = TipCalc.parsePeople(peopleEl.value);
    var tip = selectedTip === null
      ? TipCalc.parseTip(customEl.value)
      : { ok: true, hundredths: selectedTip * 100 };

    showMessage('bill', billEl, touched.bill && !bill.ok ? bill.message : '');
    showMessage('tip', customEl, touched.tip && !tip.ok ? tip.message : '');
    showMessage('people', peopleEl, touched.people && !people.ok ? people.message : '');

    if (bill.ok && tip.ok && people.ok) {
      var r = TipCalc.calculate(bill.cents, tip.hundredths, people.people);
      setResult('tax', r.taxCents);
      setResult('tip', r.tipCents);
      setResult('total', r.totalCents);
      setResult('each', r.eachPaysCents);
      setResult('extra', r.extraCents);
    } else {
      Object.keys(results).forEach(function (k) { setResult(k, null); });
    }
  }

  function renderButtons() {
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-tip')) === selectedTip));
    });
  }

  billEl.addEventListener('input', function () { touched.bill = true; update(); });
  billEl.addEventListener('blur', function () { touched.bill = true; update(); });
  peopleEl.addEventListener('input', function () { touched.people = true; update(); });
  peopleEl.addEventListener('blur', function () { touched.people = true; update(); });

  customEl.addEventListener('input', function () {
    selectedTip = null;
    touched.tip = true;
    renderButtons();
    update();
  });
  customEl.addEventListener('blur', function () {
    if (selectedTip === null) { touched.tip = true; update(); }
  });

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      selectedTip = Number(b.getAttribute('data-tip'));
      customEl.value = '';
      touched.tip = false;
      renderButtons();
      update();
    });
  });

  update();
})();
