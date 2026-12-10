/* MotorLog AI engine — labels and constants.
 * Classic script: attaches to the global MotorLog namespace (works via file://, browser <script> and node:vm). */
(function (ns) {
  'use strict';

  var LABEL = Object.freeze({
    TEMPERATURE: 'Temperature / Cooling',
    ELECTRICAL: 'Electrical Symptom',
    VIBRATION: 'Vibration / Noise',
    INSUFFICIENT: 'Insufficient / Conflicting Information',
    NO_ABNORMALITY: 'No Abnormality Reported'
  });

  ns.LABEL = LABEL;

  /* Exact strings, fixed order (AGENTS.md). */
  ns.LABELS = Object.freeze([
    LABEL.TEMPERATURE,
    LABEL.ELECTRICAL,
    LABEL.VIBRATION,
    LABEL.INSUFFICIENT,
    LABEL.NO_ABNORMALITY
  ]);

  /* Symptom labels: never combined with "No Abnormality Reported". */
  ns.SYMPTOM_LABELS = Object.freeze([LABEL.TEMPERATURE, LABEL.ELECTRICAL, LABEL.VIBRATION]);

  ns.HUMAN_REVIEW =
    'Human review required: a maintenance supervisor must verify the labels, quoted evidence, ' +
    'references and missing information before any decision. This tool does not diagnose, ' +
    'give repair instructions or provide safety clearance.';

  ns.MAX_NOTE_LENGTH = 2000;
})(globalThis.MotorLog = globalThis.MotorLog || {});
