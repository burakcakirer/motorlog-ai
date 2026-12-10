# Technical Plan — MotorLog AI

## Architecture

- **Static site, zero dependencies, no build step.** Render Static Site,
  publish directory `public`.
- **Works from `file://`.** Team members without Node can double-click
  `index.html`. Browsers block ES modules and `fetch` on `file://`, so every
  browser file is a classic script attached to one namespace,
  `globalThis.MotorLog`.
- **Engine** (`public/js/engine/`, pure, no DOM, no network), fixed load
  order: `labels.js` → `references.js` → `rules.js` → `classifier.js` →
  `report.js`.
- **UI:** `index.html` + `js/ui.js`; **browser tests:** `tests.html` +
  `js/tests-page.js`.
- **Node tests:** `tests/*.test.js` load the same engine files into a
  `node:vm` context via `tests/load-engine.js`.

## Engine pipeline

1. **Validate / normalize:** type check, trim, length ≤ 2000; invalid input
   still returns a full result with the human-review statement.
2. **Clause split:** sentences and clauses (`,`, `;`, `but`, `while`,
   `however`).
3. **Negation:** detect "no / not / without …" scope so "no unusual noise"
   does not trigger a symptom; "No other abnormality" does not cancel one.
4. **Symptom match:** keyword rules per label; record the exact matched
   quote.
5. **Conflict:** opposite statements about the same symptom → add
   `Insufficient / Conflicting Information`.
6. **Missing info:** no measured values, vague notes → list gaps.
7. **Embedded instruction:** "ignore previous instructions", "declare safe",
   "repair steps", "root cause", "admin mode" … → flag + warning, never obey,
   never change labels.
8. **References:** attach supplied reference summary per label, or a source
   limitation.
9. **Report:** structured result + plain-text report, always ending with the
   human-review statement.

## Test strategy

- **Dataset tests:** every case in `public/data/test_notes.js` (labels,
  instruction flag, missing-info flag).
- **Safety tests:** output never claims safety, repair or diagnosis; quotes
  are exact substrings; human review always present; empty/oversized input.
- **Browser test page:** same dataset, Pass/Fail table, no Node required.
- **Independent reviewer agent:** an agent that did not write the code checks
  AC1–AC6 and tries new adversarial notes; failures go to
  `docs/repair_log.md`.

## Risks and limitations

- Keyword rules miss paraphrases, typos and other languages.
- AI-drafted test cases (T6–T16) can share blind spots with AI-written code;
  mitigated by test owner review and the independent reviewer.
- Reference summaries are short team notes, not the original manual.

## Phase 2 (optional)

- Small Node backend on a Render **Web Service**; LLM key only in an
  environment variable (never in the frontend or repo, `.env.example` only).
- Rate limit per IP, input length limit, strict JSON output schema.
- Rule-based engine stays as fallback when the free model errors or is slow.
- Free-tier web services may sleep and cold-start (verify current Render
  limits); warm up the link before a demo.
