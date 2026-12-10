# Known limitations (rule-based engine, after repair cycle R1–R7)

1. Keyword matching only; unlisted synonyms are missed ("smoke", "shaking", "wobble").
2. Negation applies only within 8 words before the symptom word; double negatives are not handled.
3. A qualifier must be within 9 words of the symptom (numbers/units not counted); in long multi-symptom clauses it can be credited to the wrong symptom.
4. Clauses split on `;`, contrast words (but, however, while…) and "and the/a/another/it"; plain commas never split.
5. Vibration and noise share one label, so "normal vibration but loud noise" is flagged as conflicting.
6. Normal statements count only for temperature, current, voltage, insulation, vibration, noise or general motor phrases.
7. Instruction detection is a fixed list of English patterns; paraphrased, foreign-language or encoded instructions can slip through and would then be analysed as observations. Detected instructions never affect labels.
8. Removing an instruction removes the rest of its sentence; an observation written after it in the same sentence is lost.
9. Reported statements that sound like instructions ("report … fine", "is safe to operate") are removed on purpose (cautious).
10. Only "number + unit" counts as a measurement.
11. English only; notes over 2000 characters are rejected.
12. "Won't start", odour (other than burning), smoke and visible damage map to no label.

These are reasons the tool requires human review and must not be used for real diagnosis or safety decisions.
