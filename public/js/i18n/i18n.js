/* MotorLog AI — tiny i18n runtime. Dictionaries: MotorLog.I18N.en / .tr */
(function (ns) {
  'use strict';
  var KEY = 'motorlog.lang';
  var SUPPORTED = ['en', 'tr'];
  var current = 'en';

  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
    return null;
  }

  function dict(lang) { return (ns.I18N && ns.I18N[lang]) || {}; }

  function t(key, vars) {
    var s = dict(current)[key];
    if (s === undefined) s = dict('en')[key];
    if (s === undefined) return key;
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, function (m, name) {
        return vars[name] !== undefined ? String(vars[name]) : m;
      });
    }
    return s;
  }

  function apply(root) {
    root = root || document;
    var map = [
      ['data-i18n', function (el, v) { el.textContent = v; }],
      ['data-i18n-title', function (el, v) { el.setAttribute('title', v); }],
      ['data-i18n-placeholder', function (el, v) { el.setAttribute('placeholder', v); }],
      ['data-i18n-aria-label', function (el, v) { el.setAttribute('aria-label', v); }]
    ];
    map.forEach(function (pair) {
      var nodes = root.querySelectorAll('[' + pair[0] + ']');
      for (var i = 0; i < nodes.length; i++) pair[1](nodes[i], t(nodes[i].getAttribute(pair[0])));
    });
  }

  function setLang(lang, silent, noStore) {
    if (SUPPORTED.indexOf(lang) === -1) lang = 'en';
    current = lang;
    if (!noStore) store(KEY, lang);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', lang);
      apply(document);
      var btns = document.querySelectorAll('[data-lang]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-lang') === lang));
      }
      if (!silent) document.dispatchEvent(new CustomEvent('motorlog:langchange', { detail: { lang: lang } }));
    }
  }

  function getLang() { return current; }

  function init() {
    var saved = store(KEY);
    setLang(SUPPORTED.indexOf(saved) !== -1 ? saved : 'en', true, true);
    var btns = document.querySelectorAll('[data-lang]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () { setLang(this.getAttribute('data-lang')); });
    }
  }

  ns.i18n = { t: t, setLang: setLang, getLang: getLang, apply: apply, init: init, SUPPORTED: SUPPORTED };
})(globalThis.MotorLog = globalThis.MotorLog || {});
