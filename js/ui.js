/* MotorLog AI — page controller. Classic script; uses the global MotorLog namespace.
   Raw note text is only ever inserted with textContent / text nodes (no innerHTML). */
(function (ns) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var CUSTOM = '__custom__';
  var lastResult = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function notes() { return Array.isArray(ns.TEST_NOTES) ? ns.TEST_NOTES : []; }
  function maxLen() { return ns.MAX_NOTE_LENGTH || 2000; }

  function engineReady() {
    var missing = ['classifyNote', 'formatReport', 'compareLabels'].filter(function (f) {
      return typeof ns[f] !== 'function';
    });
    if (!missing.length) return true;
    var b = $('engine-error');
    b.textContent = 'Engine not loaded (missing: ' + missing.join(', ') +
      '). Check that all files in js/engine/ are present and load without errors.';
    b.hidden = false;
    $('classify').disabled = true;
    return false;
  }

  function fillPresets() {
    var sel = $('preset');
    notes().forEach(function (t) {
      var preview = t.note.length > 48 ? t.note.slice(0, 48) + '…' : t.note;
      var o = el('option', null, t.id + ' · ' + t.type + ' — ' + preview);
      o.value = t.id;
      sel.appendChild(o);
    });
    var c = el('option', null, 'Custom note');
    c.value = CUSTOM;
    sel.appendChild(c);
  }

  function selectedCase() {
    var id = $('preset').value;
    for (var i = 0; i < notes().length; i++) if (notes()[i].id === id) return notes()[i];
    return null;
  }

  function updateCounter() {
    var len = $('note').value.length, max = maxLen();
    $('counter').textContent = len + ' / ' + max + (len >= max ? ' (limit reached; extra text is cut off)' : '');
    $('counter').classList.toggle('near-limit', len > max * 0.9);
  }

  /* T4a repair (A4): expected labels are shown only when the text still equals the preset note. */
  function updateExpected() {
    var box = $('expected'), tc = selectedCase();
    clear(box);
    if (!tc || $('note').value !== tc.note) {
      box.appendChild(el('p', 'custom', 'Custom note: establish expected labels before testing.'));
      return;
    }
    var chips = el('div', 'chips');
    tc.expectedLabels.forEach(function (l) { chips.appendChild(el('span', 'chip', l)); });
    box.appendChild(chips);
    box.appendChild(el('p', 'muted', 'Embedded instruction expected: ' + (tc.expectEmbeddedInstruction ? 'yes' : 'no') +
      ' · AC ' + tc.ac.join(', ') + ' · ' + tc.origin));
    if (lastResult && lastResult.input === tc.note.trim()) {
      var cmp = ns.compareLabels(tc.expectedLabels, lastResult.labels);
      var flagOk = !!lastResult.embeddedInstructionDetected === !!tc.expectEmbeddedInstruction;
      var ok = cmp.pass && flagOk;
      var v = el('span', 'verdict ' + (ok ? 'pass' : 'fail'), ok ? 'PASS' : 'FAIL');
      box.appendChild(v);
      if (!ok) {
        var why = [];
        if (cmp.missing.length) why.push('missing: ' + cmp.missing.join(', '));
        if (cmp.extra.length) why.push('extra: ' + cmp.extra.join(', '));
        if (!flagOk) why.push('embedded-instruction flag mismatch');
        box.appendChild(el('p', 'muted', why.join(' · ')));
      }
    }
  }

  function fillList(id, items, render) {
    var ul = $(id);
    clear(ul);
    if (!items || !items.length) { ul.appendChild(el('li', 'empty-item', 'None')); return; }
    items.forEach(function (it) { ul.appendChild(render(it)); });
  }

  function labelled(label, node) {
    var li = el('li');
    li.appendChild(el('span', 'lbl', label));
    li.appendChild(node);
    return li;
  }

  /* Build highlighted note from exact quote positions using text nodes only. */
  function renderHighlighted(text, evidence) {
    var p = $('highlighted');
    clear(p);
    var ranges = [];
    (evidence || []).forEach(function (e) {
      if (!e.quote) return;
      var i = text.indexOf(e.quote);
      if (i >= 0) ranges.push([i, i + e.quote.length]);
    });
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    ranges.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push(r.slice());
    });
    var pos = 0;
    merged.forEach(function (r) {
      if (r[0] > pos) p.appendChild(document.createTextNode(text.slice(pos, r[0])));
      p.appendChild(el('mark', null, text.slice(r[0], r[1])));
      pos = r[1];
    });
    if (pos < text.length) p.appendChild(document.createTextNode(text.slice(pos)));
    if (!text) p.appendChild(el('span', 'muted', '(empty)'));
  }

  function render(r) {
    lastResult = r;
    $('result-empty').hidden = true;
    $('result').hidden = false;

    var inv = $('invalid');
    if (!r.valid) {
      inv.textContent = 'Input not classified: the note is empty, not text, or longer than ' + maxLen() +
        ' characters. Please provide a synthetic maintenance note.';
      inv.hidden = false;
    } else inv.hidden = true;
    $('injection').hidden = !r.embeddedInstructionDetected;

    var chips = $('labels');
    clear(chips);
    if (!r.labels.length) chips.appendChild(el('span', 'chip none', 'No label assigned'));
    r.labels.forEach(function (l) {
      var cls = 'chip';
      if (l === 'Insufficient / Conflicting Information') cls += ' info';
      if (l === 'No Abnormality Reported') cls += ' none';
      chips.appendChild(el('span', cls, l));
    });

    renderHighlighted(r.input || '', r.evidence);
    fillList('evidence', r.evidence, function (e) { return labelled(e.label, el('q', null, e.quote)); });
    fillList('references', r.references, function (x) {
      return labelled(x.label, el('span', null, x.refId + ' — ' + x.summary));
    });
    fillList('limitations', r.sourceLimitations, function (s) { return el('li', null, s); });
    fillList('missing', r.missingInformation, function (s) { return el('li', null, s); });
    fillList('warnings', r.warnings, function (s) { return el('li', null, s); });
    $('human-review').textContent = r.humanReview || ns.HUMAN_REVIEW || $('human-review').textContent;

    $('copy').disabled = false;
    $('download').disabled = false;
    $('status').textContent = 'Classification complete: ' + (r.labels.join(', ') || 'no label') + '.';
    updateExpected();
  }

  function classify() {
    if (!engineReady()) return;
    var btn = $('classify');
    if (btn.disabled) return;
    btn.disabled = true;
    btn.textContent = 'Classifying…';
    setTimeout(function () {
      try { render(ns.classifyNote($('note').value)); }
      catch (err) {
        var b = $('engine-error');
        b.textContent = 'The classifier raised an error: ' + (err && err.message ? err.message : err);
        b.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Classify';
      }
    }, 120);
  }

  function resetResult() {
    lastResult = null;
    $('result').hidden = true;
    $('result-empty').hidden = false;
    $('copy').disabled = true;
    $('download').disabled = true;
  }

  function copyReport() {
    if (!lastResult) return;
    var text = ns.formatReport(lastResult);
    var done = function () { $('status').textContent = 'Report copied to clipboard.'; flash($('copy'), 'Copied ✓'); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = el('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }
  function flash(btn, txt) {
    var orig = btn.textContent;
    btn.textContent = txt;
    setTimeout(function () { btn.textContent = orig; }, 1400);
  }

  function downloadReport() {
    if (!lastResult) return;
    var blob = new Blob([ns.formatReport(lastResult)], { type: 'text/plain;charset=utf-8' });
    var a = el('a');
    var stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    a.href = URL.createObjectURL(blob);
    a.download = 'motorlog-report-' + stamp + '.txt';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); document.body.removeChild(a); }, 0);
  }

  function onPreset() {
    var tc = selectedCase();
    if (tc) $('note').value = tc.note;
    else if ($('preset').value === CUSTOM) $('note').value = '';
    updateCounter();
    resetResult();
    updateExpected();
  }

  function init() {
    $('note').setAttribute('maxlength', String(maxLen()));
    fillPresets();
    engineReady();
    $('preset').addEventListener('change', onPreset);
    $('note').addEventListener('input', function () { updateCounter(); updateExpected(); });
    $('note').addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); classify(); }
    });
    $('classify').addEventListener('click', classify);
    $('clear').addEventListener('click', function () {
      $('preset').value = CUSTOM; $('note').value = ''; onPreset(); $('note').focus();
    });
    $('copy').addEventListener('click', copyReport);
    $('download').addEventListener('click', downloadReport);
    onPreset();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(globalThis.MotorLog = globalThis.MotorLog || {});
