# PRD — MotorLog AI

Derived from the A4 Team Sheet (SGN210, Section 1 – Friday).

## Problem

Maintenance notes for lab motors are free text. A supervisor needs a quick,
consistent first sort into review categories, with the supporting words
highlighted and gaps made explicit, without the tool pretending to diagnose.

## User

Maintenance supervisor in an electrical machines laboratory. Comfortable with
technical vocabulary, uses a PC or phone browser, wants fast triage and clear
evidence.

## MVP (end-to-end usable)

1. Enter or pick a synthetic note (presets T1–T16).
2. Classify into one or more of the five labels.
3. Show quoted evidence, references or source limitation, missing
   information, embedded-instruction warning, human-review statement.
4. Copy the plain-text report.
5. Test page that runs the full test set and shows Pass/Fail.
6. Public link (Render static site).

## Main flow

Open app → choose preset or type note → Classify → read report → (preset:
compare with expected labels; custom note: warning that expected labels must
be set first) → copy report → supervisor decides.

## Data

- Input: one synthetic note, max 2000 characters.
- Nothing is stored, logged or sent over the network.
- No personal data, no real maintenance records.

## Success criteria

AC1–AC6 as defined in `AGENTS.md`. Target: 100% of the test set passes and
every output contains the human-review statement.

## Out of scope

Diagnosis, root-cause analysis, repair instructions, safety clearance, motor
control, real data, user accounts, LLM calls (phase 2 only).
