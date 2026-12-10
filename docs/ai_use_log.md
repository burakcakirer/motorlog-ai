# AI Use Log

One row per AI session. "What we kept/changed" must be written by the team
after reviewing the output.

| # | When | Tool | Purpose / key prompt | What we kept / changed | Human owner |
|---|------|------|----------------------|------------------------|-------------|
| 1 | Before A4 class | ChatGPT | Research and plan the A4 workflow; draft specification and tests | Used planning drafts as a starting point | Team |
| 2 | Before A4 class | GLM | Generate HTML prototype (MotorLog_AI_A4.html) | Used as A4 prototype | Çağrı |
| 3 | A4 class | Render | Deploy HTML prototype | Deployment reported complete; URL not supplied in A4 | Çağrı |
| 4 | 10 Dec 2026 | Claude | Draft contract (AGENTS.md) from A4 sheet; draft test notes T6–T16 | T1–T5 copied from A4; T6–T16 pending Yusuf review. TO BE FILLED BY TEAM after review | Nuri, Yusuf |
| 5 | 10 Dec 2026 | Claude subagent A | Implement rule-based engine and Node tests per AGENTS.md | TO BE FILLED BY TEAM after review | Nuri |
| 6 | 10 Dec 2026 | Claude subagent B | Implement UI, preset selector, T4a fix, browser test page | TO BE FILLED BY TEAM after review | Çağrı |
| 7 | 10 Dec 2026 | Claude subagent C | Write README, PRD, tech plan, deploy guide, logs, render.yaml | TO BE FILLED BY TEAM after review | Burak |
| 8 | 10 Dec 2026 | Claude reviewer agent (did not see the build) | Independent AC1–AC6 audit with 28 new adversarial notes + browser/XSS checks | Found 3 high, 3 medium defects (AC4/AC5, negation); see repair_log R1–R7. TO BE CONFIRMED BY TEAM | Nuri |
| 9 | 10 Dec 2026 | Claude subagent A | Fix reviewer defects; add tests/regression.test.js (22 tests) | 54/54 tests pass. TO BE FILLED BY TEAM after review | Nuri |
| 10 | | | | | |
