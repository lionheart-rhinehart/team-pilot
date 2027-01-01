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

  // ---- Motion (anime.js from vendor/). Every helper degrades to "instant" when
  // anime.js is missing or the visitor asked for reduced motion. ----
  var ROLL_MS = 450;
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function motionOn() {
    return !!(window.anime && typeof window.anime.animate === 'function') && !(reduceQuery && reduceQuery.matches);
  }

  function animate(target, params) {
    try { return window.anime.animate(target, params); } catch (e) { return null; }
  }

  var rolls = {};
  Object.keys(results).forEach(function (k) { rolls[k] = { v: null, anim: null, timer: null }; });

  function stopRoll(st) {
    if (st.anim) { try { st.anim.cancel(); } catch (e) { /* ignore */ } st.anim = null; }
    if (st.timer) { clearTimeout(st.timer); st.timer = null; }
  }

  function setResult(key, cents) {
    var el = results[key];
    var st = rolls[key];
    stopRoll(st);
    if (cents === null) {
      el.setAttribute('data-value', '');
      el.textContent = '—';
      st.v = null;
      return;
    }
    var d = dollars(cents);
    el.setAttribute('data-value', d.plain); // always immediate, before any animation
    function finish() {
      stopRoll(st);
      st.v = cents;
      el.textContent = d.shown;
    }
    if (!motionOn() || st.v === cents) { finish(); return; }
    if (st.v === null) st.v = 0;
    st.anim = animate(st, {
      v: cents,
      duration: ROLL_MS,
      ease: 'outCubic',
      onUpdate: function () { el.textContent = dollars(Math.round(st.v)).shown; },
      onComplete: finish
    });
    if (!st.anim) { finish(); return; }
    st.timer = setTimeout(finish, ROLL_MS + 150); // safety net: always settle on the final value
  }

  // One motion at a time per element; stopping it puts the element back exactly where it started.
  function stopMotion(el, name) {
    var m = el._motion && el._motion[name];
    if (m) { try { m.cancel(); } catch (e) { /* ignore */ } }
    if (el._motion) el._motion[name] = null;
    el.style.transform = '';
    el.style.opacity = '';
  }

  function play(el, name, params) {
    stopMotion(el, name);
    if (!motionOn()) return;
    params.onComplete = function () { stopMotion(el, name); };
    el._motion = el._motion || {};
    el._motion[name] = animate(el, params);
    if (!el._motion[name]) stopMotion(el, name);
  }

  function shake(el) {
    play(el, 'shake', {
      translateX: [{ to: -7 }, { to: 6 }, { to: -4 }, { to: 2 }, { to: 0 }],
      duration: 360,
      ease: 'inOutSine'
    });
  }

  function slideIn(el) {
    play(el, 'slide', { translateY: [-8, 0], opacity: [0, 1], duration: 300, ease: 'outCubic' });
  }

  function showMessage(key, inputEl, text, fromInput) {
    var msgEl = messages[key];
    var changed = msgEl.textContent !== (text || '');
    msgEl.textContent = text || '';
    if (text) {
      inputEl.setAttribute('aria-invalid', 'true');
      if (changed) slideIn(msgEl);
      if (changed || fromInput) shake(inputEl);
    } else {
      inputEl.removeAttribute('aria-invalid');
      stopMotion(msgEl, 'slide');
      stopMotion(inputEl, 'shake');
    }
  }

  function update(source) { // source: the box being typed in ('bill', 'tip', 'people'), if any
    var bill = TipCalc.parseBill(billEl.value);
    var people = TipCalc.parsePeople(peopleEl.value);
    var tip = selectedTip === null
      ? TipCalc.parseTip(customEl.value)
      : { ok: true, hundredths: selectedTip * 100 };

    showMessage('bill', billEl, touched.bill && !bill.ok ? bill.message : '', source === 'bill');
    showMessage('tip', customEl, touched.tip && !tip.ok ? tip.message : '', source === 'tip');
    showMessage('people', peopleEl, touched.people && !people.ok ? people.message : '', source === 'people');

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

  billEl.addEventListener('input', function () { touched.bill = true; update('bill'); });
  billEl.addEventListener('blur', function () { touched.bill = true; update(); });
  peopleEl.addEventListener('input', function () { touched.people = true; update('people'); });
  peopleEl.addEventListener('blur', function () { touched.people = true; update(); });

  customEl.addEventListener('input', function () {
    selectedTip = null;
    touched.tip = true;
    renderButtons();
    update('tip');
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

  // On load the calculator eases into place, once.
  var calcBody = document.querySelector('.calc');
  if (calcBody && motionOn()) {
    animate(calcBody, {
      translateY: [22, 0], scale: [0.985, 1], opacity: [0, 1],
      duration: 700, ease: 'outExpo',
      onComplete: function () { calcBody.style.transform = ''; calcBody.style.opacity = ''; }
    });
  }
})();
