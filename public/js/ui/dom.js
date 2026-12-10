/* MotorLog AI — DOM helpers and shared UI state. No innerHTML with user text anywhere. */
(function (ns) {
  'use strict';

  function $(id) { return document.getElementById(id); }

  function el(tag, cls, text, attrs) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] === null || attrs[k] === undefined || attrs[k] === false) return;
        node.setAttribute(k, attrs[k] === true ? '' : String(attrs[k]));
      });
    }
    return node;
  }

  function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); return node; }

  function t(key, vars) { return ns.i18n ? ns.i18n.t(key, vars) : key; }

  var toastTimer = null;
  function toast(msg) {
    var box = $('toast');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.classList.remove('show'); }, 2200);
  }

  document.addEventListener('motorlog:langchange', function () {
    var box = $('toast');
    if (box) box.classList.remove('show');
  });

  /* Focus keeping across re-renders: elements carry data-fk; restore by key. */
  function focusKey() {
    var a = document.activeElement;
    return a && a.getAttribute ? a.getAttribute('data-fk') : null;
  }
  function restoreFocus(key) {
    if (!key) return false;
    var n = document.querySelector('[data-fk="' + key.replace(/"/g, '') + '"]');
    if (n && !n.disabled) { n.focus(); return true; }
    return false;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    var ta = el('textarea', null, null, { readonly: true, 'aria-hidden': 'true' });
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = el('a', null, null, { href: url, download: filename });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function badge(value, label) {
    return el('span', 'badge', label !== undefined ? label : value, { 'data-v': value });
  }

  function verdictLabel(v) { return t('v.' + (v || 'na')); }

  /* Missing-API guard: shows one translated banner listing what failed to load. */
  var missing = [];
  function requireApi(names) {
    var ok = true;
    names.forEach(function (n) {
      if (typeof ns[n] === 'undefined' && missing.indexOf(n) === -1) { missing.push(n); ok = false; }
      else if (typeof ns[n] === 'undefined') ok = false;
    });
    renderMissing();
    return ok;
  }
  function renderMissing() {
    var b = $('err-banner');
    if (!b) return;
    if (!missing.length) { b.hidden = true; return; }
    b.textContent = t('err.missing', { what: missing.join(', ') });
    b.hidden = false;
  }

  /* Shared state: note/preset (step 1), output + evaluation (step 2). */
  var state = {
    presetId: 'T1',
    note: '',
    output: '',
    version: 'V1',
    verdict: null,
    ac: { AC1: 'na', AC2: 'na', AC3: 'na', AC4: 'na', AC5: 'na', AC6: 'na' },
    reviewer: '',
    comment: ''
  };
  function emit(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail: detail || {} })); }

  function fmtTime(iso) {
    try {
      var d = new Date(iso);
      var lang = ns.i18n ? ns.i18n.getLang() : 'en';
      return d.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    } catch (e) { return String(iso || ''); }
  }

  ns.ui = {
    $: $, el: el, clear: clear, t: t, toast: toast, copyText: copyText, download: download,
    badge: badge, verdictLabel: verdictLabel, focusKey: focusKey, restoreFocus: restoreFocus, requireApi: requireApi, renderMissing: renderMissing,
    state: state, emit: emit, fmtTime: fmtTime
  };
})(globalThis.MotorLog = globalThis.MotorLog || {});
