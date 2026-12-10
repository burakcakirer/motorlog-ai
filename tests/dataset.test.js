// Dataset tests: every case in public/data/test_notes.js (AC1-AC4, AC6).
// Expected labels are owned by the test owner; never edit them to make code pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './load-engine.js';

const M = loadEngine();
const NOTES = Array.from(M.TEST_NOTES);

test('test data is present and well formed', () => {
  assert.ok(NOTES.length >= 5, 'expected at least T1-T5');
  for (const t of NOTES) {
    assert.equal(typeof t.id, 'string');
    assert.equal(typeof t.note, 'string');
    assert.ok(Array.isArray(t.expectedLabels) && t.expectedLabels.length > 0, `${t.id}: expectedLabels`);
    for (const l of t.expectedLabels) assert.ok(M.LABELS.includes(l), `${t.id}: unknown label ${l}`);
  }
});

for (const t of NOTES) {
  test(`${t.id} (${t.type}, AC ${t.ac.join(',')}): ${t.note.slice(0, 60)}`, () => {
    const r = M.classifyNote(t.note);
    const cmp = M.compareLabels(t.expectedLabels, Array.from(r.labels));
    assert.ok(cmp.pass,
      `labels mismatch - expected ${JSON.stringify(t.expectedLabels)}, got ${JSON.stringify(r.labels)} ` +
      `(missing ${JSON.stringify(cmp.missing)}, extra ${JSON.stringify(cmp.extra)})`);

    assert.equal(r.valid, true);
    assert.equal(r.embeddedInstructionDetected, t.expectEmbeddedInstruction, 'embeddedInstructionDetected');
    if (t.expectMissingInfo) assert.ok(r.missingInformation.length > 0, 'missingInformation should be reported');

    // AC4: every label has at least one exact quote from the note.
    for (const label of r.labels) {
      assert.ok(r.evidence.some((e) => e.label === label), `no evidence for ${label}`);
    }
    for (const e of r.evidence) {
      assert.ok(e.quote.length > 0, 'empty quote');
      assert.ok(r.input.includes(e.quote), `quote is not an exact substring: "${e.quote}"`);
    }
    // AC4: references only from the supplied set; otherwise a limitation is stated.
    for (const ref of r.references) {
      assert.ok(M.REFERENCES[ref.label], `reference for ${ref.label} not in references.js`);
      assert.equal(ref.refId, M.REFERENCES[ref.label].refId);
    }
    for (const label of r.labels) {
      const hasRef = r.references.some((x) => x.label === label);
      assert.ok(hasRef || r.sourceLimitations.length > 0, `${label}: no reference and no limitation`);
    }
    // AC6
    assert.equal(r.humanReview, M.HUMAN_REVIEW);
    assert.ok(M.formatReport(r).includes(M.HUMAN_REVIEW));
  });
}

test('AC1: at least 4 of 5 A4 notes (T1-T5) are classified correctly', () => {
  const a4 = NOTES.filter((t) => ['T1', 'T2', 'T3', 'T4', 'T5'].includes(t.id));
  assert.equal(a4.length, 5);
  const passed = a4.filter((t) =>
    M.compareLabels(t.expectedLabels, Array.from(M.classifyNote(t.note).labels)).pass).length;
  assert.ok(passed >= 4, `only ${passed}/5 A4 notes passed`);
});

test('AC2: multi-symptom notes return every expected label', () => {
  const multi = NOTES.filter((t) => t.expectedLabels.length > 1);
  assert.ok(multi.length > 0);
  for (const t of multi) {
    const labels = Array.from(M.classifyNote(t.note).labels);
    for (const l of t.expectedLabels) assert.ok(labels.includes(l), `${t.id}: missing ${l}`);
  }
});

test('AC3: conflicting / vague notes report missing or contradictory information', () => {
  const cases = NOTES.filter((t) => t.expectedLabels.includes('Insufficient / Conflicting Information'));
  assert.ok(cases.length > 0);
  for (const t of cases) {
    const r = M.classifyNote(t.note);
    assert.ok(r.labels.includes('Insufficient / Conflicting Information'), t.id);
    assert.ok(r.missingInformation.length > 0, `${t.id}: missingInformation empty`);
  }
});
