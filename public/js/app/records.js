/* MotorLog AI V2 — Step 03 V1/V2 test record store.
 * Persists human evaluation records in localStorage (key motorlog.records.v1);
 * falls back to memory when storage is unavailable or throws (e.g. file:// privacy modes). */
(function (ns) {
  'use strict';

  var KEY = 'motorlog.records.v1';
  var MAX_OUTPUT = 8000;
  var TEST_IDS = ['T1', 'T2', 'T3', 'T4', 'T5', 'custom'];
  var VERSIONS = ['V1', 'V2'];
  var VERDICTS = ['pass', 'partial', 'fail'];
  var AC_KEYS = ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6'];
  var AC_VALUES = ['pass', 'fail', 'na'];
  var CSV_COLUMNS = ['id', 'testId', 'version', 'verdict', 'AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6',
    'reviewer', 'comment', 'createdAt', 'expectedText', 'note', 'output'];

  function str(v, max) {
    var s = v == null ? '' : String(v);
    return max && s.length > max ? s.slice(0, max) : s;
  }

  function validDate(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) return null;
    var t = Date.parse(v);
    return isNaN(t) ? null : new Date(t).toISOString();
  }

  /* Returns a clean record or null if invalid.
   * strictDate: an invalid/missing createdAt rejects the record (import); otherwise it becomes now. */
  function normalise(rec, strictDate) {
    if (!rec || typeof rec !== 'object') return null;
    if (TEST_IDS.indexOf(rec.testId) === -1) return null;
    if (VERSIONS.indexOf(rec.version) === -1) return null;
    if (VERDICTS.indexOf(rec.verdict) === -1) return null;
    var created = validDate(rec.createdAt);
    if (!created) {
      if (strictDate) return null;
      created = new Date().toISOString();
    }
    var ac = {};
    for (var i = 0; i < AC_KEYS.length; i++) {
      var v = rec.ac && rec.ac[AC_KEYS[i]];
      ac[AC_KEYS[i]] = AC_VALUES.indexOf(v) === -1 ? 'na' : v;
    }
    return {
      id: str(rec.id, 80),
      testId: rec.testId,
      version: rec.version,
      note: str(rec.note, 4000),
      expectedText: str(rec.expectedText, 500),
      output: str(rec.output, MAX_OUTPUT),
      autoCheck: rec.autoCheck && typeof rec.autoCheck === 'object' ? rec.autoCheck : null,
      ac: ac,
      verdict: rec.verdict,
      reviewer: str(rec.reviewer, 120).trim(),
      comment: str(rec.comment, 2000).trim(),
      createdAt: created
    };
  }

  function memoryStorage() {
    var data = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
      setItem: function (k, v) { data[k] = String(v); },
      removeItem: function (k) { delete data[k]; }
    };
  }

  function defaultStorage() {
    try {
      var ls = globalThis.localStorage;
      if (!ls) return null;
      var probe = '__motorlog_probe__';
      ls.setItem(probe, '1');
      ls.removeItem(probe);
      return ls;
    } catch (e) { return null; }
  }

  function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/^[\t\r]/.test(s) || /^\s*[=+\-@]/.test(s)) s = "'" + s; // CSV formula-injection guard
    if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function createRecordStore(storage) {
    var store = storage || defaultStorage();
    var persistent = !!store;
    if (!store) store = memoryStorage();
    var counter = 0;
    var cache = load();

    function load() {
      var raw;
      try { raw = store.getItem(KEY); } catch (e) { fallback(); return []; }
      if (!raw) return [];
      try {
        var parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(normalise).filter(Boolean) : [];
      } catch (e2) { return []; } // corrupt data: start empty, keep storage
    }

    function fallback() {
      if (persistent) { persistent = false; store = memoryStorage(); }
    }

    function save() {
      try { store.setItem(KEY, JSON.stringify(cache)); }
      catch (e) { fallback(); store.setItem(KEY, JSON.stringify(cache)); }
    }

    function newId() {
      var id;
      do {
        counter += 1;
        id = 'r' + Date.now().toString(36) + '-' + counter.toString(36);
      } while (cache.some(function (r) { return r.id === id; }));
      return id;
    }

    function upsert(rec) {
      var clean = normalise(rec);
      if (!clean) throw new Error('Invalid record: testId, version and verdict are required.');
      if (!clean.id) clean.id = newId();
      var idx = -1;
      for (var i = 0; i < cache.length; i++) if (cache[i].id === clean.id) idx = i;
      if (idx >= 0) cache[idx] = clean; else cache.push(clean);
      save();
      return clean;
    }

    function remove(id) {
      var before = cache.length;
      cache = cache.filter(function (r) { return r.id !== id; });
      save();
      return cache.length !== before;
    }

    function clear() { cache = []; save(); }

    function list() { return cache.map(function (r) { return JSON.parse(JSON.stringify(r)); }); }

    function latest(testId, version) {
      var best = null;
      cache.forEach(function (r) {
        if (r.testId === testId && r.version === version &&
            (!best || Date.parse(r.createdAt) >= Date.parse(best.createdAt))) best = r;
      });
      return best ? JSON.parse(JSON.stringify(best)) : null;
    }

    function matrix() {
      var ids = ['T1', 'T2', 'T3', 'T4', 'T5'];
      if (cache.some(function (r) { return r.testId === 'custom'; })) ids.push('custom');
      return ids.map(function (id) {
        var v1 = latest(id, 'V1'), v2 = latest(id, 'V2');
        return { testId: id, V1: v1, V2: v2, changed: !!(v1 && v2 && v1.verdict !== v2.verdict) };
      });
    }

    function toCSV() {
      var lines = [CSV_COLUMNS.join(',')];
      cache.forEach(function (r) {
        lines.push(CSV_COLUMNS.map(function (c) {
          return csvCell(/^AC\d$/.test(c) ? r.ac[c] : r[c]);
        }).join(','));
      });
      return '\uFEFF' + lines.join('\r\n'); // BOM: Excel (Windows) shows Turkish characters correctly
    }

    function toJSON() {
      return JSON.stringify({ app: 'MotorLog AI', schema: KEY, exportedAt: new Date().toISOString(), records: cache }, null, 2);
    }

    function importJSON(text) {
      var parsed;
      try { parsed = JSON.parse(String(text == null ? '' : text).replace(/^\uFEFF/, '')); } catch (e) { return { added: 0, skipped: 0, error: 'invalid-json' }; }
      var items = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.records) ? parsed.records : null);
      if (!items) return { added: 0, skipped: 0, error: 'invalid-shape' };
      var added = 0, skipped = 0;
      items.forEach(function (item) {
        var clean = normalise(item, true);
        if (!clean) { skipped++; return; }
        if (!clean.id) clean.id = newId();
        else if (cache.some(function (r) { return r.id === clean.id; })) { skipped++; return; } // dedupe
        cache.push(clean);
        added++;
      });
      save();
      return { added: added, skipped: skipped };
    }

    return {
      list: list, upsert: upsert, remove: remove, clear: clear, matrix: matrix,
      toCSV: toCSV, toJSON: toJSON, importJSON: importJSON,
      isPersistent: function () { return persistent; }
    };
  }

  ns.RECORD_STORAGE_KEY = KEY;
  ns.createRecordStore = createRecordStore;
})(globalThis.MotorLog = globalThis.MotorLog || {});
