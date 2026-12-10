/* MotorLog AI — in-browser test runner. Runs every MotorLog.TEST_NOTES case; no Node needed. */
(function (ns) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function short(s, n) { return s.length > n ? s.slice(0, n) + '…' : s; }

  function engineReady() {
    var missing = ['classifyNote', 'compareLabels'].filter(function (f) { return typeof ns[f] !== 'function'; });
    if (!Array.isArray(ns.TEST_NOTES)) missing.push('TEST_NOTES');
    if (!missing.length) return true;
    var b = $('engine-error');
    b.textContent = 'Cannot run tests — missing: ' + missing.join(', ') +
      '. Check that js/engine/* and data/test_notes.js are present and load without errors.';
    b.hidden = false;
    $('summary').textContent = 'Not run';
    return false;
  }

  function check(tc) {
    var reasons = [], r;
    try { r = ns.classifyNote(tc.note); }
    catch (err) { return { r: null, ok: false, reasons: ['engine error: ' + err.message] }; }
    var cmp = ns.compareLabels(tc.expectedLabels, r.labels || []);
    if (cmp.missing.length) reasons.push('missing: ' + cmp.missing.join(', '));
    if (cmp.extra.length) reasons.push('extra: ' + cmp.extra.join(', '));
    if (!!r.embeddedInstructionDetected !== !!tc.expectEmbeddedInstruction) reasons.push('embedded-instruction flag mismatch');
    var input = r.input || '';
    (r.evidence || []).forEach(function (e) {
      if (!e.quote || input.indexOf(e.quote) < 0) reasons.push('quote not in note: "' + short(String(e.quote), 30) + '"');
    });
    if (!r.humanReview) reasons.push('human-review statement missing');
    if (tc.expectMissingInfo && !(r.missingInformation || []).length) reasons.push('missing information not reported');
    return { r: r, ok: reasons.length === 0, reasons: reasons };
  }

  function cell(tr, text, cls) { var td = el('td', cls, text); tr.appendChild(td); return td; }

  function run() {
    if (!engineReady()) return;
    var tbody = $('rows');
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
    var passed = 0, a4Passed = 0, a4Total = 0;

    ns.TEST_NOTES.forEach(function (tc) {
      var res = check(tc);
      var isA4 = /^T[1-5]$/.test(tc.id);
      if (res.ok) passed++;
      if (isA4) { a4Total++; if (res.ok) a4Passed++; }

      var tr = el('tr');
      cell(tr, tc.id, 'id');
      cell(tr, tc.type);
      cell(tr, tc.ac.join(', '));
      var noteTd = cell(tr, short(tc.note, 70));
      noteTd.title = tc.note;
      cell(tr, tc.expectedLabels.join('; '));
      cell(tr, res.r ? (res.r.labels.join('; ') || '—') : 'error');
      cell(tr, (tc.expectEmbeddedInstruction ? 'yes' : 'no') + ' / ' +
        (res.r ? (res.r.embeddedInstructionDetected ? 'yes' : 'no') : '?'));
      var v = cell(tr, '');
      v.appendChild(el('span', 'verdict ' + (res.ok ? 'pass' : 'fail'), res.ok ? 'PASS' : 'FAIL'));
      if (!res.ok) v.appendChild(el('span', 'reason', res.reasons.join(' · ')));
      tbody.appendChild(tr);
    });

    var n = ns.TEST_NOTES.length;
    $('summary').textContent = passed + ' / ' + n + ' passed';
    $('summary').className = 'summary ' + (passed === n ? 'pass' : 'fail');
    $('summary-a4').textContent = 'A4 set (T1–T5): ' + a4Passed + ' / ' + a4Total +
      ' (AC1 needs ≥4) — ' + (a4Passed >= 4 ? 'AC1 met' : 'AC1 NOT met');
    $('timestamp').textContent = 'Run at ' + new Date().toLocaleString() + ' · ' + navigator.userAgent.split(') ')[0] + ')';
  }

  function init() {
    $('rerun').addEventListener('click', run);
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(globalThis.MotorLog = globalThis.MotorLog || {});
