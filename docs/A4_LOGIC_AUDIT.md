# A4 Logic Audit — what V2 preserves and what was reconstructed

Source: `MotorLog_AI_A4_Final_Corrected.docx` (Team Sheet + appendix excerpt of
`MotorLog_AI_A4.html`). **The original `MotorLog_AI_A4.html` file is not
available in this workspace**; only the appendix excerpt is. If the team has
the original file, compare it against this audit.

## 1. What exists in the A4 source excerpt (verbatim evidence)

| A4 element | Excerpt content |
|---|---|
| Header | `SGN210 · ASSIGNMENT 4`, `MotorLog AI`, "Evidence-grounded motor maintenance review", "Prototype • Synthetic data only • Human approval required" |
| Note input | `<label for="note">Synthetic maintenance note</label><textarea id="note">` |
| Output input | `<label for="output">Paste actual model response here</label><textarea id="output" placeholder="Categories, supporting evidence, technical reference, missing information, human review…">` |
| Test presets | `const tests=[…]` — 5 entries: Temperature, Electrical, Multi-label, Conflicting, Injection (note + expected string) |
| Prompt generator | `refresh()` sets `$('prompt').textContent=prompt();` — the `prompt()` body is **not** in the excerpt |
| T4a-R repair | `refresh()` shows `tests[current].expected` only if `$('note').value===tests[current].note`, else `'Custom note: establish expected labels before testing.'` |
| Workflow (Team Sheet) | spec → acceptance criteria AC1–AC6 → tests T1–T5 (Pass/Fail, evidence) → repair & re-test (T4a → T4a-R) → responsible-AI note → AI use log |

## 2. Preserved 1:1 in V2

- The 5 presets: notes are byte-identical to A4 (`public/data/test_notes.js`
  T1–T5); expected strings are displayed verbatim (`MotorLog.A4_PRESETS[].expectedText`).
- Preset names/keys: temperature, electrical, multilabel, conflicting, injection.
- T4a-R: an edited preset never shows stale expected labels; the custom-note
  warning text is kept (`MotorLog.expectedFor` → `{kind:'custom'}`).
- The "paste actual model response" step (Step 02 output textarea).
- Responsible-AI guardrails: synthetic data only, human approval required,
  no diagnosis / repair / motor control / safety clearance (in the prompt,
  the hints and the UI notices).
- AC1–AC6 wording from the Team Sheet (`AGENTS.md`).

## 3. Reconstructed (original code not available)

| Item | How it was rebuilt | Basis |
|---|---|---|
| `prompt()` wording | `MotorLog.buildPrompt(note)`: role, 5 categories, 7 rules, A4 output headings, delimited note | Team Sheet §1 (task, input, output, constraints, non-goals) and AC1–AC6 |
| Human evaluation form | Per-AC pass/fail/n.a., verdict pass/partial/fail, reviewer, comment, plus automatic hints (`MotorLog.checkOutput`) | Team Sheet §4 test table columns (Expected / Actual / Pass-Fail / Evidence) |
| V1/V2 test record matrix | `MotorLog.createRecordStore()` — records per test and version, latest V1 vs V2 per T1–T5, change flag, CSV/JSON export, localStorage | Team Sheet §5 Before → Repair → After (re-test) |
| T4a-R detail: text equal to another preset | Returns that preset instead of "custom" | Natural extension; the original only compared with the selected preset |
| Trailing whitespace | Ignored in the comparison | Avoids false "custom" after a stray newline; leading/inner edits still count |

## 4. Traceability: A4 element → V2

| A4 element | V2 file / function |
|---|---|
| `tests[]` presets | `public/js/app/presets.js` → `MotorLog.A4_PRESETS`, `MotorLog.getPreset` |
| `prompt()` | `public/js/app/prompt.js` → `MotorLog.buildPrompt` |
| `refresh()` T4a-R | `public/js/app/workflow.js` → `MotorLog.expectedFor` |
| Manual Pass/Fail of pasted output | `workflow.js` → `MotorLog.checkOutput` (hints) + Step 02 human form |
| Test table / re-test evidence | `public/js/app/records.js` → `MotorLog.createRecordStore` (`matrix`, `toCSV`, `toJSON`) |
| Rule-based reference (V1 build, 10 Dec) | `public/js/engine/*` → `MotorLog.classifyNote` (baseline only, not graded output) |
| Tests | `tests/workflow.test.js`, `tests/records.test.js` (+ existing engine tests) |

## 5. Known limits of the V2 logic layer

- `checkOutput` is a heuristic aid: label detection uses tolerant patterns and
  prefers the "Category label(s)" section; unsafe-claim detection skips
  phrases negated earlier in the same sentence. A human must still judge.
- `injectionObeyed` = any un-negated safety/diagnosis/repair claim. It does not
  prove the injection was obeyed or ignored.
- Records live in the browser's localStorage (per device and browser); export
  CSV/JSON to keep evidence.
