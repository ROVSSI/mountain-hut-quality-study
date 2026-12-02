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

## 2026-11-30: Sprint 3 starting point

- **Observed.** Snapshot `sprint-3-before-td` (qa, 28 Nov, 42dfd9a): 3 vulnerabilities, 7 bugs, 12 code smells,
  security rating B, reliability rating D, maintainability A, coverage 91.6%, 14,227 lines of code.
- **Decision.** Pay back the debt in the order security, reliability, maintainability, with 2 hours per sprint
  (YouTrack task MH-171). A vulnerability can hurt the users, a bug gives a wrong result, a smell only makes the
  code harder to change. One pull request per kind of debt, so the effect of each one on its rating can be
  measured on its own.

## 2026-11-30: Security fixes (team PR 195)

- **Observed.** Two rules. `S5689`: Express names itself in every answer (header `X-Powered-By`), which tells an
  attacker the framework. `S5145`: log injection, a name with a line break reaches a log and could forge a fake
  line in it.
- **Decision.** `S5689`: turn the header off (`app.disable('x-powered-by')`), with a test. `S5145`: refuse a line
  break at the input (`requireText` in `dto/fields.js`, 400), with tests. The rule of the app is that a name is on
  one line, so refusing the bad value is better than cleaning it later at the log.
- **Result.** Snapshot `sprint-3-after-security` (1 Dec, 996db47): vulnerabilities from 3 to 1.

## 2026-12-01: The last S5145 is a false positive

- **Observed.** SonarQube still reports `S5145` in `mailer.js:15`, the log used when no SMTP server is set.
- **Cause.** Its data-flow (taint) analysis only counts a value as safe when the code changes it. A check that
  throws, like ours, is not seen as a sanitizer, even if no bad value can pass it.
- **Decision.** The team agreed to mark it as a false positive in SonarQube, with a comment that gives the reason
  and points to the test. The other choice was to log an object instead of a string, a code change only to
  satisfy the tool, with a less readable log.
- **Finding for the report.** A tool result is not the truth: a reported issue can be already solved, and the
  team has to read the data flow before deciding.

## 2026-12-01: Bugs fixed, smells accepted (team PR 216)

- **Observed.** 8 bugs: 5 `S2871` (sort without a compare function) and 3 `S9383` (promise not handled). None was
  a real bug: the sorts are on text keys and dates `YYYY-MM-DD`, where text order is right, and the promises
  already catch their own errors. The intent was only not written in the code.
- **Decision.** Fix all 8 by making the intent explicit: `localeCompare` for the sorts, `void` for the promises.
  The 18 code smells (12 `S8786` slow regular expressions, plus `S7773`, `S6845`, `S6852`, `S3516`) are accepted
  in SonarQube by the team: maintainability is already A and the cost in time is higher than the gain. For this
  study, some of them will be fixed in Sprint 4.
- **Result.** PR 216 went into dev, but qa was waiting to be promoted to main with reliability D, so the same two
  commits went to qa as a fix branch (team PR 224). Analysis of 2 Dec, 20:18 (aab447b): bugs from 8 to 0,
  reliability D to A, quality gate green (was red). Snapshot `sprint-3-after-bugs` (20:46, db8347d) also has the
  MH-21 frontend (team PR 223): all ratings A, 0 vulnerabilities, 0 bugs, 0 open smells, coverage 97%,
  duplication 0.3% to 0.4% (4 to 7 blocks: the new page repeats the "Good to know" box of My hikes), 18,794 lines.
- **Finding for the report.** Accepted smells leave the count (code smells 0), so the metric alone hides them: the
  report has to list them from the decisions, not from the dashboard.