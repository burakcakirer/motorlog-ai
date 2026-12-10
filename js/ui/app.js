/* MotorLog AI — app bootstrap: i18n, theme, record store, steps, step rail. */
(function (ns) {
  'use strict';
  var ui = ns.ui, $ = ui.$, t = ui.t, S = ui.state;
  var savedThisSession = false;

  function setLed(n, state) {
    var led = $('led-' + n), st = $('st-' + n);
    if (led) led.setAttribute('data-state', state);
    if (st) st.textContent = t('step.' + state);
  }

  function updateRail() {
    setLed(1, S.note && S.note.trim() ? 'done' : 'pending');
    setLed(2, savedThisSession ? 'done' : (S.output && S.output.trim() ? 'ready' : 'pending'));
    var n = ui.store ? ui.store.list().length : 0;
    setLed(3, n ? 'done' : 'pending');
  }

  function scrollSpy() {
    var links = document.querySelectorAll('.rail a[data-step]');
    if (!('IntersectionObserver' in window)) return;
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting ? e.intersectionRatio : 0; });
      var best = null, bestR = 0;
      Object.keys(visible).forEach(function (id) { if (visible[id] > bestR) { bestR = visible[id]; best = id; } });
      if (!best) return;
      for (var i = 0; i < links.length; i++) {
        var on = links[i].getAttribute('href') === '#' + best;
        if (on) links[i].setAttribute('aria-current', 'step'); else links[i].removeAttribute('aria-current');
      }
    }, { rootMargin: '-80px 0px -40% 0px', threshold: [0, 0.15, 0.4, 0.7] });
    ['step-1', 'step-2', 'step-3'].forEach(function (id) { var s = $(id); if (s) io.observe(s); });
  }

  function start() {
    if (ns.i18n) ns.i18n.init();
    if (ns.theme) ns.theme.init();
    requestAnimationFrame(function () { document.documentElement.classList.add('theme-anim'); });

    var ok = ui.requireApi(['A4_PRESETS', 'buildPrompt', 'expectedFor', 'checkOutput', 'createRecordStore', 'classifyNote']);
    try { ui.store = typeof ns.createRecordStore === 'function' ? ns.createRecordStore() : null; }
    catch (e) { ui.store = null; }

    document.addEventListener('motorlog:langchange', function () {
      document.title = t('meta.title');
      ui.renderMissing();
      updateRail();
    });
    document.title = t('meta.title');

    if (ns.A4_PRESETS) ui.step1.init();
    if (ok || ns.checkOutput) ui.step2.init();
    if (ui.store) ui.step3.init();

    document.addEventListener('motorlog:notechange', updateRail);
    document.addEventListener('motorlog:outputchange', updateRail);
    document.addEventListener('motorlog:recordsaved', function () { savedThisSession = true; });
    document.addEventListener('motorlog:recordschange', updateRail);
    updateRail();
    scrollSpy();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(globalThis.MotorLog = globalThis.MotorLog || {});
