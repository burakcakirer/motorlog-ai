/* MotorLog AI — Step 03: V1/V2 test record matrix, record list, export/import. */
(function (ns) {
  'use strict';
  var ui = ns.ui, $ = ui.$, el = ui.el, t = ui.t;
  var RANK = { fail: 0, partial: 1, pass: 2 };
  var expanded = {};
  var armedDelete = null, armTimer = null, clearArmed = false;

  function store() { return ns.ui.store; }

  function verdictCell(rec) {
    var td = el('td');
    if (!rec) { td.appendChild(el('span', 'cell-dash', t('s3.dash'))); return td; }
    td.appendChild(ui.badge(rec.verdict, ui.verdictLabel(rec.verdict)));
    var meta = ui.fmtTime(rec.createdAt) + (rec.reviewer ? ' · ' + t('s3.by', { name: rec.reviewer }) : '');
    td.appendChild(el('span', 'cell-meta', meta));
    return td;
  }

  function deltaCell(row) {
    var td = el('td');
    if (!row.V1 || !row.V2) { td.appendChild(el('span', 'cell-dash', '—')); return td; }
    var d = RANK[row.V2.verdict] - RANK[row.V1.verdict];
    var v = d > 0 ? 'up' : d < 0 ? 'down' : 'same';
    var key = d > 0 ? 's3.improved' : d < 0 ? 's3.regressed' : 's3.same';
    td.appendChild(el('span', 'delta', (d > 0 ? '▲ ' : d < 0 ? '▼ ' : '= ') + t(key), { 'data-v': v }));
    return td;
  }

  function presetName(id) {
    var p = ns.getPreset ? ns.getPreset(id) : null;
    return p ? t('preset.' + p.key) : t('s3.custom');
  }

  function renderMatrix() {
    var table = ui.clear($('matrix'));
    var thead = el('thead'), hr = el('tr');
    [t('s3.test'), 'V1', 'V2', t('s3.changed')].forEach(function (h) { hr.appendChild(el('th', null, h, { scope: 'col' })); });
    thead.appendChild(hr);
    table.appendChild(thead);
    var tbody = el('tbody');
    var rows = store() ? store().matrix() : [];
    rows.forEach(function (row) {
      var tr = el('tr');
      var th = el('td', 'cell-test', row.testId === 'custom' ? '—' : row.testId);
      th.appendChild(el('span', 'cell-sub', presetName(row.testId)));
      tr.appendChild(th);
      tr.appendChild(verdictCell(row.V1));
      tr.appendChild(verdictCell(row.V2));
      tr.appendChild(deltaCell(row));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  }

  function disarm() {
    armedDelete = null;
    clearTimeout(armTimer);
  }

  function recordItem(rec) {
    var item = el('article', 'rec');
    var head = el('div', 'rec-head');
    head.appendChild(el('span', 'rec-id', rec.testId === 'custom' ? t('s3.custom') : rec.testId));
    head.appendChild(ui.badge(rec.version));
    head.appendChild(ui.badge(rec.verdict, ui.verdictLabel(rec.verdict)));
    if (rec.reviewer) head.appendChild(el('span', 'hint', t('s3.by', { name: rec.reviewer })));
    head.appendChild(el('time', 'rec-time', ui.fmtTime(rec.createdAt), { datetime: rec.createdAt }));
    item.appendChild(head);

    var acs = el('div', 'rec-acs');
    Object.keys(rec.ac || {}).forEach(function (k) {
      acs.appendChild(el('span', 'badge', k + ' ' + ui.verdictLabel(rec.ac[k]), { 'data-v': rec.ac[k] }));
    });
    item.appendChild(acs);
    if (rec.comment) item.appendChild(el('p', 'rec-comment', rec.comment));

    var out = el('pre', 'rec-out', rec.output);
    out.hidden = !expanded[rec.id];
    var row = el('div', 'btn-row');
    var view = el('button', 'btn btn-sm', t(expanded[rec.id] ? 's3.hide' : 's3.view'),
      { type: 'button', 'aria-expanded': String(!!expanded[rec.id]), 'aria-controls': 'out-' + rec.id, 'data-fk': 'view:' + rec.id });
    out.id = 'out-' + rec.id;
    view.addEventListener('click', function () { expanded[rec.id] = !expanded[rec.id]; renderRecords(); });
    var del = el('button', 'btn btn-sm btn-danger' + (armedDelete === rec.id ? ' armed' : ''),
      t(armedDelete === rec.id ? 's3.confirmDelete' : 's3.delete'), { type: 'button', 'data-fk': 'del:' + rec.id });
    del.addEventListener('click', function () {
      if (armedDelete === rec.id) {
        disarm();
        var ids = sortedIds();
        var idx = ids.indexOf(rec.id);
        store().remove(rec.id);
        ids.splice(idx, 1);
        pendingFocus = ids.length ? 'del:' + ids[Math.min(idx, ids.length - 1)] : 'heading';
        ui.emit('motorlog:recordschange');
      } else {
        armedDelete = rec.id;
        clearTimeout(armTimer);
        armTimer = setTimeout(function () { disarm(); renderRecords(); }, 4000);
        renderRecords();
      }
    });
    row.appendChild(view);
    row.appendChild(del);
    item.appendChild(row);
    item.appendChild(out);
    return item;
  }

  var pendingFocus = null;
  function sortedList() {
    var list = store() ? store().list() : [];
    return list.sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
  }
  function sortedIds() { return sortedList().map(function (r) { return r.id; }); }

  /* Re-render keeps keyboard focus: same element by data-fk, or an explicit target after delete/clear. */
  function renderRecords() {
    var fk = pendingFocus || ui.focusKey();
    pendingFocus = null;
    var box = ui.clear($('records'));
    var list = sortedList();
    if (!list.length) box.appendChild(el('div', 'empty', t('s3.empty')));
    list.forEach(function (rec) { box.appendChild(recordItem(rec)); });
    $('export-csv').disabled = !list.length;
    $('export-json').disabled = !list.length;
    renderClear(list.length);
    if (fk === 'heading') $('records-heading').focus();
    else if (fk && !ui.restoreFocus(fk) && /^(del|view):/.test(fk)) $('records-heading').focus();
  }

  function renderClear(n) {
    var btn = $('clear-all');
    btn.disabled = !n;
    if (!n) clearArmed = false;
    btn.classList.toggle('armed', clearArmed);
    btn.textContent = clearArmed ? t('s3.confirmClear', { n: n }) : t('s3.clear');
    $('clear-cancel').hidden = !clearArmed;
  }

  function stamp() {
    var d = new Date();
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  function render() { renderMatrix(); renderRecords(); }

  function init() {
    $('mem-warn').hidden = !store() || store().isPersistent();
    $('export-csv').addEventListener('click', function () {
      ui.download('motorlog-records-' + stamp() + '.csv', store().toCSV(), 'text/csv;charset=utf-8');
    });
    $('export-json').addEventListener('click', function () {
      ui.download('motorlog-records-' + stamp() + '.json', store().toJSON(), 'application/json');
    });
    $('import-json').addEventListener('change', function () {
      var file = this.files && this.files[0];
      var input = this;
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var r = store().importJSON(String(reader.result || ''));
        var msg = $('io-msg');
        if (r.error) { msg.textContent = t('s3.importFail'); msg.setAttribute('data-v', 'bad'); }
        else { msg.textContent = t('s3.imported', r); msg.setAttribute('data-v', 'ok'); }
        input.value = '';
        ui.emit('motorlog:recordschange');
      };
      reader.readAsText(file);
    });
    $('clear-all').addEventListener('click', function () {
      if (clearArmed) { clearArmed = false; store().clear(); pendingFocus = 'heading'; ui.emit('motorlog:recordschange'); }
      else { clearArmed = true; renderClear(store().list().length); }
    });
    $('clear-cancel').addEventListener('click', function () { clearArmed = false; renderClear(store().list().length); $('clear-all').focus(); });
    document.addEventListener('motorlog:recordschange', render);
    document.addEventListener('motorlog:langchange', render);
    render();
  }

  ns.ui.step3 = { init: init, render: render };
})(globalThis.MotorLog = globalThis.MotorLog || {});
