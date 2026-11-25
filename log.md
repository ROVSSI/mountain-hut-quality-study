# Decisions log

## 2026-11-25: Proposal approved, study set up

- Prof. Tamburri approved the first proposal: a documented report of the quality evolution of the team platform.
- The material of the study lives in this repository; the improvements are made in the team repository through
  the normal flow (issue, branch, pull request into dev), and are linked from here.

## 2026-11-25: The 18 Nov drop is a change of scope, not of quality

- **Observed.** In SonarQube Cloud, between the analyses of 17 and 18 Nov, the lines of code go from 27,337 to
  12,676, vulnerabilities from 24 to 2, duplication from 1.8% to 0.2%, coverage from 29.4% to 97.2%.
- **Cause.** The team defined the analysis scope with `sonar.exclusions` (tests, docs, mockups, migrations,
  scripts, the mock server and configuration files left out) and fixed the coverage paths. The code itself
  barely changed.
- **Decision.** The analyses of 16 and 17 Nov are not used as quality data. Every snapshot of the study uses the
  same scope (`scripts/sonar-scope.properties`).

## 2026-11-25: Sprint 1 rebuilt with a local SonarQube

- **Observed.** SonarQube Cloud was set up during Sprint 2, so Sprint 1 has no analysis.
- **Decision.** Analyse the Sprint 1 release commit (1493f97, Demo 1, 6 Nov) and the Sprint 2 tag (595796b) with
  SonarQube Community Build 26.11 in Docker, with the same scope and the server coverage of that commit
  (455 and 904 tests, all passing).
- **Check.** The local Sprint 2 result matches the cloud one: same smells (9), bugs (7), debt (162 min),
  duplication and coverage. The only differences are one vulnerability (jssecurity:S5145, log injection in
  `server/src/mailer.js`), because taint analysis exists only in the cloud edition, and 37 lines of code.
  So the local Sprint 1 numbers can be compared with the cloud ones, keeping that gap in mind.

## 2026-11-25: First reading of Sprint 1 to Sprint 2

| Metric | Sprint 1 | Sprint 2 |
|---|---|---|
| Lines of code | 7,505 | 12,749 |
| Code smells | 5 | 9 |
| Technical debt | 82 min | 162 min |
| Bugs | 3 | 7 |
| Vulnerabilities | 1 | 2 (3 in the cloud) |
| Duplication | 0.0% | 0.2% |
| Server coverage | 96.9% | 97.3% |
| Reliability rating | D | D |
| Security rating | B | B |

- The code grew by 70%, the debt by 98%: the debt grows faster than the code.
- The same few rules make almost all the issues, and they repeat in new code:
  - `javascript:S2871` sort without a compare function (bug, critical): 1 then 5. It alone keeps the
    reliability rating at D.
  - `javascript:S8786` regular expressions with super-linear backtracking (smell, major): 4 then 8.
  - `javascript:S9383` promise not awaited or handled (bug, major): 2 then 2.
- The debt is small in absolute terms (under 3 hours), but the trend and the repeated rules point to habits,
  not to single mistakes. That is the starting point for choosing the improvements.
