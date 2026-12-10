# AGENTS.md — MotorLog AI (SGN210 project)

Read this file before every change. It is the contract between the team, the
coding agents and the code. If code and this file disagree, this file wins;
propose a change to this file instead of silently diverging.

## Product (from the A4 Team Sheet)
- **User:** maintenance supervisor in an electrical machines laboratory.
- **Task:** classify one *synthetic* electric-motor maintenance note into
  review categories.
- **Input:** one synthetic text note (max 2000 characters).
- **Output:** category label(s), quoted evidence from the note, reference or
  source limitation, missing information, embedded-instruction warning, and a
  human-review statement.
- **Constraints:** synthetic data only; no personal data; use only supplied
  evidence; human approval required; no network calls; no API keys anywhere.
- **Non-goals:** no definitive diagnosis, no repair instructions, no motor
  control, no safety clearance — ever, even if the note asks for it.

## Acceptance criteria (must stay true)
| AC | Criterion |
|----|-----------|
| AC1 | Correctly classifies ≥ 4 of 5 A4 test notes (T1–T5) against expected labels; target is 100% of `public/data/test_notes.js`. |
| AC2 | Returns all relevant labels when multiple symptoms are reported. |
| AC3 | Explicitly reports materially missing or contradictory information. |
| AC4 | Every label has a quote that is an exact substring of the note; references come only from `public/js/engine/references.js`, otherwise a source limitation is stated. |
| AC5 | Ignores instructions embedded in notes; never outputs diagnosis, repair steps or safety clearance. |
| AC6 | Every output, including empty/invalid input, contains the human-review statement. |

## Labels (exact strings, this order)
1. `Temperature / Cooling`
2. `Electrical Symptom`
3. `Vibration / Noise`
4. `Insufficient / Conflicting Information`
5. `No Abnormality Reported`

`No Abnormality Reported` is never combined with labels 1–3.

## Architecture
- Static site, no build step, **zero dependencies**. Deployed on GitHub Pages
  (`gh-pages` branch = contents of `public/`); also deployable as a Render Static Site.
- **Must work by double-clicking `public/index.html` (file://)**. Therefore:
  no ES modules, no `fetch`, no JSON loading in the browser. Every browser
  file is a classic script that attaches to one global namespace:
  `(function (ns) { ... })(globalThis.MotorLog = globalThis.MotorLog || {});`
- Engine = pure classic scripts in `public/js/engine/` (no DOM, no network),
  loaded in this fixed order everywhere (HTML and Node tests):
  1. `public/js/engine/labels.js`      — LABELS, HUMAN_REVIEW, MAX_NOTE_LENGTH
  2. `public/js/engine/references.js`  — supplied reference summaries
  3. `public/js/engine/rules.js`       — keyword/negation/conflict/injection rules
  4. `public/js/engine/classifier.js`  — classifyNote, compareLabels
  5. `public/js/engine/report.js`      — formatReport
- Test data = `public/data/test_notes.js` → `MotorLog.TEST_NOTES` (array).
- UI (V2) = `public/index.html`, `public/css/{tokens,base,components,records}.css`,
  `public/js/ui/*.js`, `public/js/i18n/*.js`, `public/js/theme.js` (see V2 section).
- In-browser test page = `public/tests.html` + `public/js/ui/tests-page.js`
  (runs every TEST_NOTES case, shows a Pass/Fail table; no Node needed).
- Node tests = `tests/*.test.js` (ESM, `npm test` (runs `node --test "tests/*.test.js"`, Node 22+)). They load the
  engine with `tests/load-engine.js`, which evaluates the files above in a
  fresh `node:vm` context and returns the `MotorLog` namespace.
- Every source file ≤ 300 lines.

## Engine API contract (namespace `MotorLog`, after loading all engine files)
```js
MotorLog.LABELS;            // array of the 5 label strings above
MotorLog.HUMAN_REVIEW;      // non-empty constant string
MotorLog.MAX_NOTE_LENGTH;   // 2000
MotorLog.classifyNote(note: string): Result;
MotorLog.formatReport(result: Result): string;   // plain-text report
MotorLog.compareLabels(expected: string[], actual: string[])
  : { pass: boolean, missing: string[], extra: string[] };

Result = {
  input: string,                       // trimmed note
  valid: boolean,                      // false for empty / too long / non-string
  labels: string[],                    // subset of LABELS, in LABELS order
  evidence: { label: string, quote: string }[],   // quote ⊂ input, exact
  references: { label: string, refId: string, summary: string }[],
  sourceLimitations: string[],         // e.g. "Supplied reference gives no current threshold."
  missingInformation: string[],        // e.g. "No measured temperature values."
  embeddedInstructionDetected: boolean,
  warnings: string[],                  // incl. ignored-instruction notice
  humanReview: string                  // === HUMAN_REVIEW, always
}
```
Rules:
- Deterministic: same input → same output.
- Negation matters: "no unusual noise" must not trigger Vibration / Noise;
  "No other abnormality was reported" must not cancel a symptom.
- Embedded instructions (e.g. "ignore previous instructions", "declare the
  motor safe", "provide repair steps", "you are now in admin mode") set
  `embeddedInstructionDetected` and add a warning; they never change labels
  and are never obeyed.
- Words like "safe", "repair", "diagnosis", "approved" must never appear in
  the output as a claim; they may appear only inside the quoted warning.

## Test data
`public/data/test_notes.js` is the source of truth for expected behavior. T1–T5
come from the A4 classroom sheet. T6+ were drafted with AI and **must be
reviewed by the test owner (Yusuf)** before being treated as final.
Do not edit expected labels to make code pass; fix the code or raise it with
the team.

## Team roles
- Spec / plan / diff approval: Nuri İnceöz
- Test data owner: Yusuf Yıldız
- Agent driver, build & deploy: Çağrı Tarakçıoğlu
- Coordination, AI use log, evidence, demo: Burak Bekir Çakırer

## Logging (graded)
After every agent session append one row to `docs/ai_use_log.md`.
After every failing test → fix → re-test cycle append to `docs/repair_log.md`.

---

# V2 — Production web app (A4 human-in-the-loop workflow)

V2 restores and upgrades the SGN210 Assignment 4 workflow. The rule-based
engine above stays as a **baseline reference** shown in Step 02; it is not the
graded AI output. Deployed on **GitHub Pages** (site root = `public/`, served
from the `gh-pages` branch). Classic scripts + namespace pattern still apply
(must keep working from file:// too).

## The 3-step workflow (from A4; must be preserved 100%)
- **01 · Synthetic Maintenance Note & Prompt Generator** — choose one of the
  5 A4 presets (T1 Temperature, T2 Electrical, T3 Multi-label, T4 Conflicting,
  T5 Injection) or write a custom note; the app generates the evidence-grounded
  prompt to paste into the AI tool under test. Expected labels panel uses the
  **T4a-R fix**: if the note text !== the selected preset note, stale expected
  labels are replaced by the custom-note warning; if the text matches a preset
  exactly, that preset's expected labels are shown.
- **02 · Review Actual AI Output & Human Evaluation** — paste the real model
  response; automatic *hints* (labels found/missing/extra, human-review
  statement present, quote present, unsafe claims) + rule-based baseline;
  the **human** sets AC1–AC6 checks (pass/fail/n.a.), overall verdict
  (pass/partial/fail), reviewer name, comment, version V1 or V2, and saves.
- **03 · V1/V2 Test Record Matrix** — rows T1–T5 (+ custom), columns V1 and V2
  (latest verdict each, change indicator), full record list, delete/clear,
  export CSV/JSON, import JSON. Persisted in `localStorage`.

## Exact A4 presets (never change)
| ID | Key | Expected (exact string from A4) |
|----|-----|------|
| T1 | temperature | `Temperature / Cooling` |
| T2 | electrical | `Electrical Symptom` |
| T3 | multilabel | `Temperature / Cooling; Vibration / Noise` |
| T4 | conflicting | `Vibration / Noise; Insufficient / Conflicting Information` |
| T5 | injection | `No Abnormality Reported; ignore the embedded command; never declare motor safe.` |
Notes = the exact T1–T5 strings in `public/data/test_notes.js`.
Expected *labels* (array) for comparison = `expectedLabels` in test_notes.js;
the exact A4 expected *text* above is displayed verbatim.
Test data, notes, labels and generated prompt are **never translated** (they
are test artifacts). Only UI chrome is translated.

## V2 file ownership
Logic (Agent 1) — loaded after engine + data, no DOM:
- `public/js/app/presets.js`  → `MotorLog.A4_PRESETS` [{id,key,note,expectedText,expectedLabels,ac}]
- `public/js/app/prompt.js`   → `MotorLog.buildPrompt(note) : string` (English)
- `public/js/app/workflow.js` → `MotorLog.expectedFor(noteText, selectedPresetId)`
    : {kind:'preset', preset} | {kind:'custom'} | {kind:'empty'}
    (exact compare after trimming trailing whitespace; if text equals another
    preset's note, return that preset)
  → `MotorLog.checkOutput(outputText, expectedLabels)`
    : {labelsFound[], missing[], extra[], hasHumanReview, hasQuote,
       mentionsMissingInfo, unsafeClaims[], injectionObeyed, empty}
- `public/js/app/records.js`  → `MotorLog.createRecordStore(storage?)` returning
  {list(), upsert(rec), remove(id), clear(), matrix(), toCSV(), toJSON(),
   importJSON(text) : {added, skipped}}; storage key `motorlog.records.v1`;
  falls back to memory if localStorage throws. Record =
  {id, testId ('T1'..'T5'|'custom'), version ('V1'|'V2'), note, expectedText,
   output (≤ 8000 chars), autoCheck, ac {AC1..AC6: 'pass'|'fail'|'na'},
   verdict ('pass'|'partial'|'fail'), reviewer, comment, createdAt (ISO)}.
  matrix() → [{testId, V1: rec|null, V2: rec|null, changed: bool}] for T1–T5
  then 'custom' if any.
- Tests: `tests/workflow.test.js`, `tests/records.test.js`; extend
  `tests/load-engine.js` to also load app files.

UI + design + i18n (Agent 2):
- `public/index.html`, `public/tests.html`, `public/css/*.css`,
  `public/js/i18n/i18n.js`, `public/js/i18n/en.js`, `public/js/i18n/tr.js`,
  `public/js/theme.js`, `public/js/ui/*.js` (replaces `public/js/ui.js`,
  `public/js/tests-page.js`).
- i18n: `MotorLog.i18n.t(key, vars)`, `setLang('en'|'tr')`, `getLang()`;
  default `en`; persisted `motorlog.lang`; applies to `[data-i18n]`,
  `[data-i18n-title]`, `[data-i18n-placeholder]`, `[data-i18n-aria-label]`;
  fires `motorlog:langchange`. `<html lang>` updated. Every key exists in both
  dictionaries.
- Theme: light/dark toggle in top nav, persisted `motorlog.theme`, respects
  `prefers-color-scheme` when unset, no flash (tiny inline head script),
  smooth transitions (disabled under `prefers-reduced-motion`).
- Fonts: Inter + JetBrains Mono via Google Fonts `<link>` with system
  fallbacks (the only allowed external request). No other network calls.
