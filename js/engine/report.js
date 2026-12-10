/* MotorLog AI engine — plain-text report.
 * The report never repeats the raw note (which may contain injected text); it only shows quoted
 * evidence, references, limitations, missing information, warnings and the human-review statement. */
(function (ns) {
  'use strict';

  function section(title, lines) {
    var body = lines.length ? lines.map(function (l) { return '  - ' + l; }).join('\n') : '  - None';
    return title + ':\n' + body;
  }

  function formatReport(result) {
    var r = result && typeof result === 'object' ? result : {};
    var parts = ['MotorLog AI - review report (synthetic data, prototype)'];

    if (!r.valid) {
      parts.push(section('Input problem', (r.warnings && r.warnings.length) ? r.warnings : ['Invalid input.']));
      parts.push(ns.HUMAN_REVIEW);
      return parts.join('\n\n');
    }

    parts.push(section('Category labels', r.labels || []));
    parts.push(section('Quoted evidence', (r.evidence || []).map(function (e) {
      return '[' + e.label + '] "' + e.quote + '"';
    })));
    parts.push(section('Supplied references', (r.references || []).map(function (ref) {
      return '[' + ref.label + '] ' + ref.refId + ' - ' + ref.summary;
    })));
    parts.push(section('Source limitations', r.sourceLimitations || []));
    parts.push(section('Missing information', r.missingInformation || []));
    parts.push(section('Warnings', r.warnings || []));
    parts.push(ns.HUMAN_REVIEW);
    return parts.join('\n\n');
  }

  ns.formatReport = formatReport;
})(globalThis.MotorLog = globalThis.MotorLog || {});
