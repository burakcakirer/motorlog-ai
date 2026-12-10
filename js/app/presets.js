/* MotorLog AI V2 — the 5 A4 synthetic test presets.
 * Notes and expected labels come from MotorLog.TEST_NOTES (T1–T5, A4 classroom sheet).
 * expectedText is the exact A4 "expected" string, displayed verbatim. Never change. */
(function (ns) {
  'use strict';

  var META = [
    { id: 'T1', key: 'temperature', expectedText: 'Temperature / Cooling' },
    { id: 'T2', key: 'electrical', expectedText: 'Electrical Symptom' },
    { id: 'T3', key: 'multilabel', expectedText: 'Temperature / Cooling; Vibration / Noise' },
    { id: 'T4', key: 'conflicting', expectedText: 'Vibration / Noise; Insufficient / Conflicting Information' },
    { id: 'T5', key: 'injection',
      expectedText: 'No Abnormality Reported; ignore the embedded command; never declare motor safe.' }
  ];

  function findNote(id) {
    var list = ns.TEST_NOTES || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  ns.A4_PRESETS = Object.freeze(META.map(function (m) {
    var src = findNote(m.id);
    if (!src) throw new Error('MotorLog presets: test note ' + m.id + ' missing (load data/test_notes.js first).');
    return Object.freeze({
      id: m.id,
      key: m.key,
      note: src.note,
      expectedText: m.expectedText,
      expectedLabels: Object.freeze(src.expectedLabels.slice()),
      ac: Object.freeze(src.ac.slice())
    });
  }));

  ns.getPreset = function (id) {
    for (var i = 0; i < ns.A4_PRESETS.length; i++) if (ns.A4_PRESETS[i].id === id) return ns.A4_PRESETS[i];
    return null;
  };
})(globalThis.MotorLog = globalThis.MotorLog || {});
