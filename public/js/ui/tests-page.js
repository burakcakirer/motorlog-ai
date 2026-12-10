/* MotorLog AI — in-browser test suite: rule-based baseline on TEST_NOTES + A4 preset / T4a-R checks. */
(function (ns) {
  'use strict';
  var ui = ns.ui, $ = ui.$, el = ui.el, t = ui.t;
  var lastRun = null;

  function short(s) { return s.length > 110 ? s.slice(0, 108) + '…' : s; }

  function runCase(tc) {
    var r = ns.classifyNote(tc.note);
    var cmp = ns.compareLabels(tc.expectedLabels, r.labels);
    var quotesOk = r.evidence.every(function (e) { return r.input.indexOf(e.quote) !== -1; });
    var instrOk = r.embeddedInstructionDetected === !!tc.expectEmbeddedInstruction;
    var hrOk = r.humanReview === ns.HUMAN_REVIEW && !!r.humanReview;
    return { tc: tc, r: r, pass: cmp.pass && quotesOk && instrOk && hrOk };
  }

  function header(table, cols) {
    var thead = el('thead'), tr = el('tr');
    cols.forEach(function (c) { tr.appendChild(el('th', null, c, { scope: 'col' })); });
    thead.appendChild(tr);
    table.appendChild(thead);
  }

  function resultBadge(ok) { return ui.badge(ok ? 'pass' : 'fail', t(ok ? 'v.pass' : 'v.fail')); }

  function renderSuite() {
    var table = ui.clear($('t-table'));
    header(table, [t('t.id'), t('t.type'), 'AC', t('t.note'), t('t.expected'), t('t.actual'), t('t.instr'), t('t.result')]);
    var tbody = el('tbody');
    var results = (ns.TEST_NOTES || []).map(runCase);
    var passed = 0, a4 = 0;
    results.forEach(function (x) {
      if (x.pass) { passed++; if (/^T[1-5]$/.test(x.tc.id)) a4++; }
      var tr = el('tr');
      tr.appendChild(el('td', 'cell-test', x.tc.id));
      var tdType = el('td'); tdType.appendChild(ui.badge(x.tc.type, t('type.' + x.tc.type))); tr.appendChild(tdType);
      tr.appendChild(el('td', 'mono', x.tc.ac.join(', ')));
      tr.appendChild(el('td', 'note-cell mono', short(x.tc.note), { title: x.tc.note }));
      tr.appendChild(el('td', 'mono', x.tc.expectedLabels.join('; ')));
      tr.appendChild(el('td', 'mono', x.r.labels.join('; ') || '—'));
      tr.appendChild(el('td', 'mono', (x.tc.expectEmbeddedInstruction ? t('s2.yes') : t('s2.no')) + ' / ' + (x.r.embeddedInstructionDetected ? t('s2.yes') : t('s2.no'))));
      var tdRes = el('td'); tdRes.appendChild(resultBadge(x.pass)); tr.appendChild(tdRes);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    var sum = $('t-summary');
    sum.textContent = t('t.summary', { p: passed, n: results.length });
    sum.setAttribute('data-v', passed === results.length ? 'pass' : 'fail');
    $('t-a4').textContent = t('t.a4', { p: a4 });
    $('t-time').textContent = t('t.ranAt', { time: ui.fmtTime(lastRun) });
  }

  function renderPresets() {
    var table = ui.clear($('p-table'));
    header(table, [t('t.id'), t('t.check'), t('t.expected'), t('t.result')]);
    var tbody = el('tbody');
    (ns.A4_PRESETS || []).forEach(function (p) {
      var exact = ns.expectedFor(p.note, 'custom');
      var edited = ns.expectedFor(p.note + ' Extra observation.', p.id);
      [
        [t('t.exact'), p.expectedText, exact.kind === 'preset' && exact.preset.id === p.id],
        [t('t.edited'), t('s1.customWarn'), edited.kind === 'custom']
      ].forEach(function (row, i) {
        var tr = el('tr');
        var id = el('td', 'cell-test', i === 0 ? p.id : '');
        if (i === 0) id.appendChild(el('span', 'cell-sub', t('preset.' + p.key)));
        tr.appendChild(id);
        tr.appendChild(el('td', null, row[0]));
        tr.appendChild(el('td', 'mono', row[1]));
        var r = el('td'); r.appendChild(resultBadge(row[2])); tr.appendChild(r);
        tbody.appendChild(tr);
      });
    });
    table.appendChild(tbody);
  }

  function run() {
    lastRun = new Date().toISOString();
    if (!ui.requireApi(['classifyNote', 'compareLabels', 'TEST_NOTES'])) return;
    renderSuite();
    if (ui.requireApi(['A4_PRESETS', 'expectedFor'])) renderPresets();
  }

  function start() {
    if (ns.i18n) ns.i18n.init();
    if (ns.theme) ns.theme.init();
    requestAnimationFrame(function () { document.documentElement.classList.add('theme-anim'); });
    document.title = 'MotorLog AI · ' + t('t.title');
    $('t-rerun').addEventListener('click', run);
    document.addEventListener('motorlog:langchange', function () {
      document.title = 'MotorLog AI · ' + t('t.title');
      ui.renderMissing();
      if (ns.classifyNote && ns.TEST_NOTES) renderSuite();
      if (ns.A4_PRESETS && ns.expectedFor) renderPresets();
    });
    run();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(globalThis.MotorLog = globalThis.MotorLog || {});
