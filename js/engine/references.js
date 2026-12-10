/* MotorLog AI engine — supplied reference summaries.
 *
 * TEAM ACTION REQUIRED: these summaries are short, generic descriptions of what the A4 sheet says the
 * supplied course reference covers. They are NOT quotations and contain no thresholds or numbers.
 * The team must verify each summary against the actual supplied document before submission.
 *
 * Only labels listed here may cite a reference (AC4). Every other label gets a source limitation. */
(function (ns) {
  'use strict';

  var SOURCE = 'ABB low voltage motors manual, section 7.1 (supplied course reference)';

  ns.REFERENCE_SOURCE = SOURCE;

  ns.REFERENCES = Object.freeze({
    'Temperature / Cooling': Object.freeze({
      refId: 'REF-ABB-7.1',
      source: SOURCE,
      summary: 'Maintenance section that gives context for motor temperature and ventilation / cooling checks.'
    }),
    'Vibration / Noise': Object.freeze({
      refId: 'REF-ABB-7.1',
      source: SOURCE,
      summary: 'Maintenance section that gives context for vibration, noise and bearing condition checks.'
    })
  });

  /* Stated when a label has no supplied reference, or the reference cannot settle the question. */
  ns.SOURCE_LIMITATIONS = Object.freeze({
    'Temperature / Cooling':
      'Supplied reference gives temperature and ventilation context only; no temperature threshold is applied.',
    'Electrical Symptom': 'Supplied reference gives no current/voltage threshold.',
    'Vibration / Noise':
      'Supplied reference gives vibration and noise context only; no vibration threshold is applied.',
    'Insufficient / Conflicting Information':
      'No supplied reference can resolve vague or conflicting reports; measurements are needed.',
    'No Abnormality Reported':
      'The note reports no abnormality; the supplied reference is not used to confirm motor condition.'
  });

  /* Sanity: keys must be valid labels. */
  Object.keys(ns.REFERENCES).concat(Object.keys(ns.SOURCE_LIMITATIONS)).forEach(function (k) {
    if (ns.LABELS.indexOf(k) === -1) throw new Error('references.js: unknown label ' + k);
  });
})(globalThis.MotorLog = globalThis.MotorLog || {});
