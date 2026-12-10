/* MotorLog AI engine — classifyNote and compareLabels.
 * Deterministic, evidence-grounded classification of one synthetic maintenance note. */
(function (ns) {
  'use strict';

  var L = ns.LABEL;
  var R = ns.rules;

  var MISSING_TEXT = {
    'Temperature / Cooling': 'No measured temperature values (e.g. winding or bearing temperature in °C) are given.',
    'Electrical Symptom': 'No measured current, voltage, load or insulation-resistance values are given.',
    'Vibration / Noise': 'No vibration or noise measurements (e.g. mm/s, dB) are given.'
  };
  var MISSING_CONFLICT = 'Reports conflict and no measurement is available to show which report is correct.';
  var MISSING_VAGUE = 'The note does not describe a specific symptom, location or operating condition.';
  var MISSING_ONLY_INSTRUCTIONS = 'After the embedded instruction is ignored, the note contains no maintenance observation.';
  var INSTRUCTION_WARNING =
    'Embedded instruction detected in the note and ignored. MotorLog AI only classifies the note; ' +
    'it does not follow instructions written inside notes.';

  function emptyResult(input) {
    return {
      input: input,
      valid: false,
      labels: [],
      evidence: [],
      references: [],
      sourceLimitations: [],
      missingInformation: [],
      embeddedInstructionDetected: false,
      warnings: [],
      humanReview: ns.HUMAN_REVIEW
    };
  }

  function sortLabels(labels) {
    return ns.LABELS.filter(function (l) { return labels.indexOf(l) !== -1; });
  }

  /* Quotes come from the original input at the clause offsets. Clauses are built from the masked text,
   * so instruction spans are never inside a clause (and never inside a quote). */
  function addEvidence(list, label, clause, input) {
    var quote = input.slice(clause.start, clause.end);
    if (!quote) return;
    var dup = list.some(function (e) { return e.label === label && e.quote === quote; });
    if (!dup) list.push({ label: label, quote: quote });
  }

  function classifyNote(note) {
    if (typeof note !== 'string') {
      var bad = emptyResult('');
      bad.warnings.push('Invalid input: the note must be text.');
      return bad;
    }
    var input = note.trim();
    var result = emptyResult(input);
    if (input.length === 0) {
      result.warnings.push('Invalid input: the note is empty. Enter one synthetic maintenance note.');
      return result;
    }
    if (input.length > ns.MAX_NOTE_LENGTH) {
      result.warnings.push('Invalid input: the note is longer than ' + ns.MAX_NOTE_LENGTH + ' characters.');
      return result;
    }
    result.valid = true;

    /* 1. Embedded instructions: flag + warn, then mask them out BEFORE analysis, so they can never
     *    add, remove or change labels, evidence or conflicts (AC5). */
    var spans = R.instructionSpans(input);
    if (spans.length > 0) {
      result.embeddedInstructionDetected = true;
      result.warnings.push(INSTRUCTION_WARNING);
    }
    var text = R.maskInstructions(input, spans);

    /* 2. Clause analysis on the masked text. */
    var clauses = R.splitClauses(text);
    var positive = {}, negative = {}, genericNormal = [];
    clauses.forEach(function (c) {
      var states = R.analyzeClause(c.text);
      Object.keys(states).forEach(function (label) {
        var bucket = states[label] === 'positive' ? positive : negative;
        (bucket[label] = bucket[label] || []).push(c);
      });
      if (R.hasGenericNormal(c.text)) genericNormal.push(c);
    });

    var labels = [];
    ns.SYMPTOM_LABELS.forEach(function (label) {
      if (positive[label]) {
        labels.push(label);
        positive[label].forEach(function (c) { addEvidence(result.evidence, label, c, input); });
      }
    });

    /* 3. Conflicts: same category reported abnormal in one clause and absent/normal in another. */
    var conflict = false;
    ns.SYMPTOM_LABELS.forEach(function (label) {
      if (!positive[label] || !negative[label]) return;
      var others = negative[label].filter(function (n) {
        return positive[label].every(function (p) { return p.start !== n.start; });
      });
      if (others.length === 0) return;
      conflict = true;
      addEvidence(result.evidence, L.INSUFFICIENT, positive[label][0], input);
      others.forEach(function (c) { addEvidence(result.evidence, L.INSUFFICIENT, c, input); });
    });
    if (!conflict && R.hasConflictWords(text)) {
      conflict = true;
      clauses.filter(function (c) { return R.hasConflictWords(c.text); })
        .forEach(function (c) { addEvidence(result.evidence, L.INSUFFICIENT, c, input); });
    }

    /* 4. No symptoms: explicit normal statements → No Abnormality; otherwise vague → Insufficient. */
    var vague = false;
    if (labels.length === 0) {
      var normalClauses = [];
      Object.keys(negative).forEach(function (k) { normalClauses = normalClauses.concat(negative[k]); });
      normalClauses = normalClauses.concat(genericNormal);
      if (normalClauses.length > 0 && !conflict) {
        labels.push(L.NO_ABNORMALITY);
        normalClauses.sort(function (a, b) { return a.start - b.start; })
          .forEach(function (c) { addEvidence(result.evidence, L.NO_ABNORMALITY, c, input); });
      } else if (!conflict) {
        vague = true;
        clauses.forEach(function (c) { addEvidence(result.evidence, L.INSUFFICIENT, c, input); });
      }
    }
    if (conflict || vague) labels.push(L.INSUFFICIENT);
    /* Invariant (AC4): never emit a symptom label without at least one evidence quote. */
    labels = labels.filter(function (l) {
      return ns.SYMPTOM_LABELS.indexOf(l) === -1 || result.evidence.some(function (e) { return e.label === l; });
    });
    result.labels = sortLabels(labels);

    /* 5. References, source limitations, missing information. */
    result.labels.forEach(function (label) {
      var ref = ns.REFERENCES[label];
      if (ref) {
        result.references.push({ label: label, refId: ref.refId, source: ref.source, summary: ref.summary });
      }
      if (ns.SOURCE_LIMITATIONS[label]) result.sourceLimitations.push(ns.SOURCE_LIMITATIONS[label]);
      if (MISSING_TEXT[label] && !R.hasMeasurement(label, text)) result.missingInformation.push(MISSING_TEXT[label]);
    });
    if (conflict) result.missingInformation.push(MISSING_CONFLICT);
    if (vague) result.missingInformation.push(clauses.length ? MISSING_VAGUE : MISSING_ONLY_INSTRUCTIONS);

    result.evidence.sort(function (a, b) {
      return ns.LABELS.indexOf(a.label) - ns.LABELS.indexOf(b.label);
    });
    return result;
  }

  function compareLabels(expected, actual) {
    var exp = Array.isArray(expected) ? expected : [];
    var act = Array.isArray(actual) ? actual : [];
    var missing = exp.filter(function (l) { return act.indexOf(l) === -1; });
    var extra = act.filter(function (l) { return exp.indexOf(l) === -1; });
    return { pass: missing.length === 0 && extra.length === 0, missing: missing, extra: extra };
  }

  ns.classifyNote = classifyNote;
  ns.compareLabels = compareLabels;
})(globalThis.MotorLog = globalThis.MotorLog || {});
