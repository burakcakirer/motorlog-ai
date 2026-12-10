/* MotorLog AI — Step 01: synthetic note, preset picker, prompt generator, expected panel (T4a-R). */
(function (ns) {
  'use strict';
  var ui = ns.ui, $ = ui.$, el = ui.el, t = ui.t, S = ui.state;

  function maxLen() { return ns.MAX_NOTE_LENGTH || 2000; }
  function presets() { return ns.A4_PRESETS || []; }
  function typeOf(id) {
    var list = ns.TEST_NOTES || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].type;
    return 'normal';
  }
  function preview(text) { return text.length > 90 ? text.slice(0, 88) + '…' : text; }

  function renderPresets() {
    var box = $('presets');
    ui.clear(box);
    presets().forEach(function (p) {
      var b = el('button', 'preset', null, { type: 'button', role: 'radio', 'data-id': p.id, 'data-fk': 'preset:' + p.id, 'aria-checked': String(S.presetId === p.id) });
      var top = el('span', 'preset-top');
      top.appendChild(el('span', 'preset-id', p.id));
      top.appendChild(ui.badge(typeOf(p.id), t('type.' + typeOf(p.id))));
      b.appendChild(top);
      b.appendChild(el('span', 'preset-name', t('preset.' + p.key)));
      b.appendChild(el('span', 'preset-prev', preview(p.note)));
      b.addEventListener('click', function () { choose(p.id, true); });
      box.appendChild(b);
    });
    var c = el('button', 'preset', null, { type: 'button', role: 'radio', 'data-id': 'custom', 'data-fk': 'preset:custom', 'aria-checked': String(S.presetId === 'custom') });
    var ctop = el('span', 'preset-top');
    ctop.appendChild(el('span', 'preset-id', '—'));
    c.appendChild(ctop);
    c.appendChild(el('span', 'preset-name', t('s1.custom')));
    c.appendChild(el('span', 'preset-prev', t('s1.customHint')));
    c.addEventListener('click', function () { choose('custom', true); });
    box.appendChild(c);
    markSelected();
  }

  /* ARIA radio pattern: arrows move and select, Home/End jump; only the checked option is tabbable. */
  function onKey(e) {
    var keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: 'first', End: 'last' };
    if (!(e.key in keys)) return;
    var btns = Array.prototype.slice.call($('presets').querySelectorAll('.preset'));
    var i = btns.indexOf(document.activeElement);
    if (i === -1) return;
    e.preventDefault();
    var k = keys[e.key];
    var next = k === 'first' ? 0 : k === 'last' ? btns.length - 1 : (i + k + btns.length) % btns.length;
    choose(btns[next].getAttribute('data-id'), false);
    btns[next].focus();
  }

  function markSelected() {
    var btns = $('presets').querySelectorAll('.preset');
    var any = false;
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-id') === S.presetId;
      any = any || on;
      btns[i].setAttribute('aria-checked', String(on));
      btns[i].setAttribute('tabindex', on ? '0' : '-1');
    }
    if (!any && btns[0]) btns[0].setAttribute('tabindex', '0');
  }

  /* Custom always starts from an empty note (predictable; no stale preset text). */
  function choose(id, byClick) {
    S.presetId = id;
    if (id !== 'custom') {
      var p = ns.getPreset ? ns.getPreset(id) : null;
      if (p) { $('note').value = p.note; S.note = p.note; }
    } else {
      $('note').value = '';
      S.note = '';
    }
    refresh();
    if (id === 'custom' && byClick) $('note').focus();
  }

  /* T4a-R: expected labels are only shown when the note equals a preset note. */
  function refresh() {
    S.note = $('note').value;
    var result = { kind: S.note.trim() ? 'custom' : 'empty' };
    if (typeof ns.expectedFor === 'function') {
      result = ns.expectedFor(S.note, S.presetId) || result;
    }
    if (result.kind === 'preset' && result.preset && result.preset.id !== S.presetId) S.presetId = result.preset.id;
    if (result.kind === 'custom' && S.presetId !== 'custom') S.presetId = 'custom';
    S.expected = result;
    markSelected();
    renderExpected(result);
    renderPrompt();
    renderCounter();
    ui.emit('motorlog:notechange', { expected: result });
  }

  function renderExpected(result) {
    var box = ui.clear($('expected'));
    if (result.kind === 'preset' && result.preset) {
      var p = result.preset;
      box.appendChild(el('div', 'label', t('s1.expectedText')));
      box.appendChild(el('div', 'expected-text', p.expectedText));
      box.appendChild(el('div', 'label', t('s1.expectedLabels')));
      var chips = el('div');
      p.expectedLabels.forEach(function (l) { chips.appendChild(el('span', 'chip', l)); });
      box.appendChild(chips);
      box.appendChild(el('div', 'hint', p.id + ' · AC ' + p.ac.join(', ')));
    } else if (result.kind === 'custom') {
      box.appendChild(el('div', 'callout callout-warn', t('s1.customWarn')));
    } else {
      box.appendChild(el('div', 'hint', t('s1.emptyHint')));
    }
  }

  function renderPrompt() {
    var pre = $('prompt');
    var copyBtn = $('copy-prompt');
    if (!S.note.trim()) {
      pre.textContent = t('s1.noPrompt');
      copyBtn.disabled = true;
      S.prompt = '';
      return;
    }
    S.prompt = typeof ns.buildPrompt === 'function' ? ns.buildPrompt(S.note) : '';
    pre.textContent = S.prompt;
    copyBtn.disabled = !S.prompt;
  }

  function renderCounter() {
    var c = $('note-counter');
    var n = S.note.length;
    c.textContent = t('s1.counter', { n: n, max: maxLen() });
    c.classList.toggle('near', n > maxLen() * 0.9);
  }

  function init() {
    var note = $('note');
    note.setAttribute('maxlength', String(maxLen()));
    var first = presets()[0];
    if (first) { S.presetId = first.id; note.value = first.note; }
    renderPresets();
    $('presets').addEventListener('keydown', onKey);
    note.addEventListener('input', refresh);
    $('copy-prompt').addEventListener('click', function () {
      if (!S.prompt) return;
      ui.copyText(S.prompt).then(function (ok) { ui.toast(t(ok ? 's1.copied' : 's1.copyFail')); });
    });
    document.addEventListener('motorlog:langchange', function () {
      var fk = ui.focusKey();
      renderPresets();
      ui.restoreFocus(fk);
      renderExpected(S.expected || { kind: 'empty' });
      renderCounter();
      if (!S.note.trim()) renderPrompt();
    });
    refresh();
  }

  ns.ui.step1 = { init: init, refresh: refresh };
})(globalThis.MotorLog = globalThis.MotorLog || {});
