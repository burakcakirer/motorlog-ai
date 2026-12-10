/* MotorLog AI — light/dark theme toggle. The no-flash bootstrap lives inline in <head>. */
(function (ns) {
  'use strict';
  var KEY = 'motorlog.theme';

  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function system() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function current() { return document.documentElement.getAttribute('data-theme') || system(); }

  function paint(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      var dark = theme === 'dark';
      btn.setAttribute('aria-pressed', String(dark));
      var key = dark ? 'theme.toLight' : 'theme.toDark';
      btn.setAttribute('data-i18n-title', key);
      btn.setAttribute('data-i18n-aria-label', key);
      if (ns.i18n) { btn.title = ns.i18n.t(key); btn.setAttribute('aria-label', ns.i18n.t(key)); }
    }
  }

  function set(theme) {
    paint(theme);
    try { localStorage.setItem(KEY, theme); } catch (e) { /* storage unavailable */ }
  }

  function init() {
    paint(saved() || system());
    var btn = document.getElementById('theme-toggle');
    if (btn) btn.addEventListener('click', function () { set(current() === 'dark' ? 'light' : 'dark'); });
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onChange = function () { if (!saved()) paint(system()); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
    }
    document.addEventListener('motorlog:langchange', function () { paint(current()); });
  }

  ns.theme = { init: init, set: set, current: current };
})(globalThis.MotorLog = globalThis.MotorLog || {});
