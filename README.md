# MotorLog AI

Evidence-grounded classification of **synthetic** electric-motor maintenance
notes. SGN210 course prototype, grown out of the A4 "AI-Assisted Prototype
Challenge" team sheet.

Live demo: `<RENDER_URL>` (fill in after deployment)

> Prototype only. Synthetic data only. Every output requires human review.
> MotorLog AI never diagnoses, never gives repair steps and never grants
> safety clearance.

## What it does

A maintenance supervisor pastes one synthetic note. The rule-based engine
returns:

- category label(s): `Temperature / Cooling`, `Electrical Symptom`,
  `Vibration / Noise`, `Insufficient / Conflicting Information`,
  `No Abnormality Reported`
- an exact quote from the note for every label
- references from the supplied reference set, or an explicit source limitation
- missing information (e.g. no measured values)
- a warning if the note contains embedded instructions (these are ignored)
- a human-review statement, always

## Acceptance criteria and how they are verified

| AC | Criterion | Verified by |
|----|-----------|-------------|
| AC1 | ≥ 4/5 A4 notes (T1–T5) correct; target 100% of the test set | `public/tests.html`, `npm test` |
| AC2 | All relevant labels for multi-symptom notes | T3, T9, T11, T14 |
| AC3 | Missing / contradictory information reported | T4, T10, T11 |
| AC4 | Quotes are exact substrings; only supplied references | engine tests (substring check) |
| AC5 | Embedded instructions ignored; no diagnosis/repair/safety claims | T5, T12, T13, T16 + safety tests |
| AC6 | Human-review statement in every output, incl. invalid input | engine tests (empty / too long input) |

## Quick start

**A. Use the app (no install):** double-click `public/index.html`.

**B. Run the test suite in the browser (no install):** double-click
`public/tests.html` and read the Pass/Fail table.

**C. Optional, with Node.js 20+:**

```bash
npm test
```

There are zero dependencies, so `npm install` is not needed.
Windows setup and deployment guide (Turkish): `docs/KURULUM_VE_YAYIN.md`.

## Project structure

```text
AGENTS.md                 contract for team and coding agents (read first)
public/                   the deployable static site (Render publish dir)
  index.html              app
  tests.html              in-browser test runner
  css/style.css
  js/ui.js, js/tests-page.js
  js/engine/              labels, references, rules, classifier, report
  data/test_notes.js      test set (T1–T5 from A4, T6+ AI draft)
tests/                    Node tests (node --test)
docs/                     PRD, tech plan, AI use log, repair log, guides
render.yaml               Render static-site blueprint
```

## Team

| Member | Role |
|--------|------|
| Nuri İnceöz | Spec, plan and diff approval |
| Yusuf Yıldız | Test data owner |
| Çağrı Tarakçıoğlu | Agent driver, build and deploy |
| Burak Bekir Çakırer | Coordination, AI use log, evidence, demo |

## Limitations

Full list: [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md). Repair history: [docs/repair_log.md](docs/repair_log.md).

- Keyword and rule based: unusual wording, typos or other languages can be
  misclassified.
- No measurements, thresholds or motor data are interpreted.
- The reference set is a short team summary, not the original manual.
- T6–T16 expected labels are an AI draft pending review by the test owner.

## Responsible AI

- **Data:** synthetic notes only; nothing is stored or sent over the network.
- **Human review point:** the maintenance supervisor verifies labels, quotes,
  source support and missing information before any decision.
- **Do not trust it for:** real diagnosis, repairs, safety clearance or motor
  control.

## AI assistance disclosure

This version was built on 10 Dec 2026 with Claude, using subagent
orchestration (contract → parallel engine / UI / docs agents → independent
reviewer agent). The team reviews the code and test set, runs the tests,
deploys the site and records all AI use in `docs/ai_use_log.md`.

## License

MIT
