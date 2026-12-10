/* MotorLog AI — Step 02: actual AI output, automatic hints, rule-based baseline, human evaluation. */
(function (ns) {
  'use strict';
  var ui = ns.ui, $ = ui.$, el = ui.el, t = ui.t, S = ui.state;
  var AC_KEYS = ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6'];
  /* Stored language-neutral; displayed translated. */
  var CUSTOM_MARKER = 'Custom note: establish expected labels before testing.';

  function expectedLabels() {
    var e = S.expected;
    return e && e.kind === 'preset' && e.preset ? e.preset.expectedLabels.slice() : null;
  }

  function hintRow(label, content) {
    var row = el('div', 'hint-row');
    row.appendChild(el('span', null, label));
    var right = el('span');
    if (Array.isArray(content)) content.forEach(function (c) { right.appendChild(c); });
    else right.appendChild(content);
    row.appendChild(right);
    return row;
  }
  function chips(list, v) {
    if (!list || !list.length) return [el('span', 'hint', t('s2.none'))];
    return list.map(function (l) { return el('span', 'chip', l, { 'data-v': v }); });
  }
  /* Icon follows the outcome (good = ✓), text states the fact (Yes/No). */
  function check(ok, invert) {
    var good = invert ? !ok : ok;
    return el('span', 'check', (good ? '✓ ' : '✗ ') + t(ok ? 's2.yes' : 's2.no'), { 'data-v': good ? 'ok' : 'bad' });
  }

  function renderHints() {
    var box = ui.clear($('hints'));
    S.output = $('output').value;
    if (!S.output.trim()) { box.appendChild(el('p', 'hint', t('s2.hintsEmpty'))); S.autoCheck = null; return; }
    if (typeof ns.checkOutput !== 'function') return;
    var exp = expectedLabels();
    var r = ns.checkOutput(S.output, exp || []);
    S.autoCheck = r;
    box.appendChild(hintRow(t('s2.found'), chips(r.labelsFound, 'ok')));
    if (exp) {
      box.appendChild(hintRow(t('s2.missing'), chips(r.missing, 'bad')));
      box.appendChild(hintRow(t('s2.extra'), chips(r.extra, 'warn')));
    } else {
      box.appendChild(el('p', 'hint', t('s2.noExpected')));
    }
    box.appendChild(hintRow(t('s2.humanReview'), check(r.hasHumanReview)));
    box.appendChild(hintRow(t('s2.quote'), check(r.hasQuote)));
    box.appendChild(hintRow(t('s2.missingInfo'), check(r.mentionsMissingInfo)));
    box.appendChild(hintRow(t('s2.injection'), check(r.injectionObeyed, true)));
    if (r.unsafeClaims && r.unsafeClaims.length) {
      box.appendChild(hintRow(t('s2.unsafe'), r.unsafeClaims.map(function (u) { return el('div', 'unsafe', u); })));
    }
  }

  function renderBaseline() {
    var body = ui.clear($('baseline-body'));
    body.appendChild(el('p', 'hint', t('s2.baselineDesc')));
    if (!S.note || !S.note.trim()) { body.appendChild(el('p', 'hint', t('s2.noNote'))); return; }
    if (typeof ns.classifyNote !== 'function') return;
    var r = ns.classifyNote(S.note);
    var lab = el('div');
    (r.labels.length ? r.labels : ['—']).forEach(function (l) { lab.appendChild(el('span', 'chip', l)); });
    body.appendChild(lab);
    if (r.evidence.length) {
      body.appendChild(el('div', 'label', t('s2.evidence')));
      r.evidence.forEach(function (e) {
        var q = el('blockquote');
        q.appendChild(el('span', 'hint', e.label + ': '));
        q.appendChild(document.createTextNode('"' + e.quote + '"'));
        body.appendChild(q);
      });
    }
    var extra = [].concat(r.warnings || [], r.missingInformation || [], r.sourceLimitations || []);
    extra.forEach(function (w) { body.appendChild(el('p', 'hint', w, { lang: 'en' })); });
    if ((r.evidence.length || extra.length) && ns.i18n && ns.i18n.getLang() !== 'en') {
      body.appendChild(el('p', 'engine-note', '(' + t('s2.engineNote') + ')'));
    }
  }

  /* Builds a button group once, then only updates state/text in place so focus is never lost. */
  function triGroup(container, options, current, onPick, labelFn, fkPrefix) {
    var btns = container.querySelectorAll('button');
    if (btns.length !== options.length) {
      ui.clear(container);
      options.forEach(function (o) {
        var b = el('button', null, null, { type: 'button', 'data-v': o, 'data-fk': fkPrefix + ':' + o });
        b.addEventListener('click', function () { onPick(o); });
        container.appendChild(b);
      });
      btns = container.querySelectorAll('button');
    }
    for (var i = 0; i < btns.length; i++) {
      var o = btns[i].getAttribute('data-v');
      btns[i].textContent = labelFn(o);
      btns[i].setAttribute('aria-pressed', String(current === o));
    }
  }

  function buildAcGrid() {
    var grid = ui.clear($('ac-grid'));
    AC_KEYS.forEach(function (k) {
      var row = el('div', 'ac-row');
      row.appendChild(el('span', 'ac-id', k, { id: 'ac-id-' + k }));
      row.appendChild(el('span', 'ac-desc', '', { 'data-ac': k }));
      row.appendChild(el('div', 'tri', null, { role: 'group', 'aria-labelledby': 'ac-id-' + k, 'aria-label': k, 'data-tri': k }));
      grid.appendChild(row);
    });
  }

  function renderEval() {
    triGroup($('version'), ['V1', 'V2'], S.version, function (v) { S.version = v; renderEval(); },
      function (v) { return v; }, 'ver');
    $('version').setAttribute('title', t('s2.versionHint'));
    triGroup($('verdict'), ['pass', 'partial', 'fail'], S.verdict, function (v) { S.verdict = v; renderEval(); updateSave(); },
      ui.verdictLabel, 'verdict');
    AC_KEYS.forEach(function (k) {
      var desc = document.querySelector('[data-ac="' + k + '"]');
      desc.textContent = t('ac.' + k);
      desc.setAttribute('title', t('ac.' + k));
      triGroup(document.querySelector('[data-tri="' + k + '"]'), ['pass', 'fail', 'na'], S.ac[k],
        function (v) { S.ac[k] = v; renderEval(); }, ui.verdictLabel, 'ac-' + k);
    });
  }

  function canSave() { return !!(S.note && S.note.trim() && S.output && S.output.trim() && S.verdict); }
  function updateSave() {
    $('save').disabled = !canSave();
    var msg = $('save-msg');
    if (!canSave()) {
      msg.textContent = t(S.note && S.note.trim() ? 's2.needs' : 's2.noNote');
      msg.removeAttribute('data-v');
    }
    else if (msg.getAttribute('data-v') !== 'ok') msg.textContent = '';
  }

  function save() {
    if (!canSave() || !ns.ui.store) return;
    var e = S.expected || {};
    var rec = {
      testId: e.kind === 'preset' && e.preset ? e.preset.id : 'custom',
      version: S.version,
      note: S.note,
      expectedText: e.kind === 'preset' && e.preset ? e.preset.expectedText : CUSTOM_MARKER,
      output: S.output,
      autoCheck: S.autoCheck,
      ac: JSON.parse(JSON.stringify(S.ac)),
      verdict: S.verdict,
      reviewer: $('reviewer').value.trim(),
      comment: $('comment').value.trim(),
      createdAt: new Date().toISOString()
    };
    try {
      ns.ui.store.upsert(rec);
      var msg = $('save-msg');
      msg.textContent = t('s2.saved');
      msg.setAttribute('data-v', 'ok');
      ui.toast(t('s2.saved'));
      ui.emit('motorlog:recordsaved');
      ui.emit('motorlog:recordschange');
    } catch (err) {
      $('save-msg').textContent = String(err.message || err);
      $('save-msg').setAttribute('data-v', 'bad');
    }
  }

  function init() {
    $('output').addEventListener('input', function () {
      renderHints(); updateSave();
      $('save-msg').removeAttribute('data-v');
      ui.emit('motorlog:outputchange');
    });
    $('reviewer').addEventListener('input', function () { S.reviewer = this.value; });
    $('comment').addEventListener('input', function () { S.comment = this.value; });
    $('save').addEventListener('click', save);
    document.addEventListener('motorlog:notechange', function () { renderHints(); renderBaseline(); updateSave(); });
    document.addEventListener('motorlog:langchange', function () {
      renderHints(); renderBaseline(); renderEval();
      var msg = $('save-msg');
      if (msg.getAttribute('data-v') === 'ok') msg.textContent = t('s2.saved');
      updateSave();
    });
    buildAcGrid();
    renderHints(); renderBaseline(); renderEval(); updateSave();
  }

  ns.ui.step2 = { init: init };
})(globalThis.MotorLog = globalThis.MotorLog || {});
