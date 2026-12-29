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
## 2026-12-10: Sprint 4 starting point

- **Observed.** Snapshot `sprint-4-before-td` (qa, 10 Dec 14:59, 4bf9c75): all ratings A, 0 vulnerabilities,
  0 bugs, 0 hotspots, 1 open code smell (`S7773`, `MenuEditor.jsx:161`, new since Sprint 3), coverage 95.6%,
  duplication 0.3%, 19,040 lines of code. The snapshot keeps only the open issues: the 18 accepted in Sprint 3
  are not in it. On the qa page they are 12 `S8786`, 2 `S7773`, 2 `S6845`, 1 `S6852`, 1 `S3516`, plus the
  `S5145` false positive.
- **Decision.** 3 hours of technical debt in Sprint 4 (YouTrack task MH-232), in the same order as Sprint 3:
  security, reliability, maintainability. Before deciding, re-read the smells accepted in Sprint 3 one by one.

## 2026-12-10: Vulnerable dependencies (team PR 251)

- **Observed.** SonarQube reports 0 vulnerabilities, but `npm audit` on the client finds 6 vulnerable packages:
  1 critical (`cross-spawn`), 2 high (`react-router`, `react-router-dom`), 3 moderate (`minimatch` and the
  `eslint` packages that use it). The server has none.
- **Cause.** SonarQube analyses the code we write, not the packages we install. Known vulnerabilities of packages
  are published as advisories (GHSA), and only a dependency tool such as `npm audit` compares them with the
  versions in `package-lock.json`.
- **Decision.** `npm audit fix` without `--force`: every package moves to a fixed version inside the ranges of
  `package.json` (react-router 7.18.4 to 7.18.7, eslint 10.13.0 to 10.16.0), so no code change. Only
  `package-lock.json` changes; lint and build pass.
- **Finding for the report.** The severity of an advisory is not the risk for the project. The critical one is in
  a development tool (eslint) and only works on Windows; the high ones are in the only package that reaches the
  users, and they concern server-side rendering, which the app does not use. All were fixed because the cost was
  a few minutes. The team strategy has no dependency check: SonarQube alone left this debt invisible.

## 2026-12-10: Number.parseFloat and Number.NaN (team PR 252)

- **Observed.** `S7773` asks for `Number.parseFloat` and `Number.NaN` instead of the globals: 1 open
  (`MenuEditor.jsx:161`) and 2 accepted in Sprint 3 (`bookingDates.js:35`, `dto/menus.js:21`).
- **Decision.** Fix all 3: the `Number.` versions are the same functions and values, so the behaviour cannot
  change, and the cost is 2 minutes each. Fixing the accepted ones too removes the rule from the project.

## 2026-12-10: Slow regular expressions (team PR 256)

- **Observed.** 12 `S8786`, all accepted in Sprint 3 as "cost higher than gain". A regular expression is slow
  when one text can match it in many ways: when the match fails, the engine tries all of them. Measured with
  Node on crafted texts of 40,000 characters: email 6.3 s, phone 2.9 s, trailing spaces 3.0 s, link 2.7 s; the
  time grows four times when the length doubles. Node runs the server on one thread and Express accepts JSON
  bodies up to 100 kB, so one request with such an email (sign up, log in) would block every user for about
  10 s, and one menu of 100 kB (staff) about 18 s, because the 2,000 characters limit of the menu is checked
  after that regular expression.
- **Decision.** Read each of the 12 by who sends the text and how long it can be.
  - Fixed, 9: the email and phone checks of the server (`dto/fields.js`) and their copies in the client
    (`hikers.js`, `validateAuthForms.js`), rewritten so that each character matches in one way only; the trailing
    spaces of the menu (`domain/menu.js:68`, `menuText.js:26`) with `trimEnd()`; the spaces around a text
    (`menuText.js:163`) with `trimStart()` and `trimEnd()`. After the fix the same texts take 1 ms (40,000
    characters) and 8 ms (menu of 100 kB).
  - Accepted, 3, with the reason in a SonarQube comment: `domain/menu.js:27` runs only after the 2,000
    characters limit (a few milliseconds at worst); `config.js:88` and `passwordReset.js:9` read `APP_URL`, set
    in the server configuration and never by a user.
  - The new email pattern also refuses `a@b..c`, `a@.b.c` and `a@b.c.`, which the old one let through by mistake.
- **Problem met.** While rewriting the phone check, a wrong condition (`&&` in place of `|| !`) made the server
  accept `abc` as a phone. All 310 unit tests still passed: no test sends a phone without digits. It was found by
  trying the inputs by hand before the commit.
- **Finding for the report.** The Sprint 3 decision was taken on the label of the rule (code smell, maintainability
  already A), not on the code. Read again, two of the "smells" were a denial of service open to anyone: an
  accepted issue has to be re-checked when the time is there. And paying back debt is a code change like any
  other: where the tests are missing, it can add a bug.

## 2026-12-10: Accessibility smells and the blocker

- **Observed.** `S6845` (2): `tabIndex` on the scrollable menu boxes (`MenuCard.jsx:16`, `ReadMenuDialog.jsx:43`).
  `S6852`: the menu editor (`contentEditable` with `role="textbox"`) is said not to be tabbable. `S3516`
  (blocker): the error handler of `useMyHikes.js:43` returns `false` in both its branches.
- **Plan.** `S6845`: false positive. The `tabIndex` lets a keyboard user focus the box and scroll it (WCAG 2.1.1);
  the fix the rule suggests would make long menus unreachable by keyboard. `S6852`: also a false positive
  (`contentEditable` is already reachable with Tab), but adding `tabIndex={0}` costs nothing and changes nothing.
  `S3516`: the rule is right on the form, the value is the same on purpose; rewrite the handler with one return.
- **Finding for the report.** Neither "always fix" nor "always accept" works: here one rule would harm the users
  if followed, and the only blocker is a real, if small, readability problem.
- **Result (15 Dec, team PR 304).** `S3516` and `S6852` fixed as planned: the error handler keeps its side effects
  inside one condition (only the latest request may change the page) and ends with a single `return false`; the
  editor gets `tabIndex={0}`. Lint, build and the 206 client tests pass. They close in SonarQube when the next batch
  reaches qa. `S6845` stays accepted (won't fix), with the keyboard reason.
- **Problem met.** The first rewrite of `S3516` changed the behaviour: it joined the two conditions as
  `error.status === 401 || mine !== lastLoad.current`, so a stale answer would have logged the hiker out, for
  any error. Lint passed and no test covers a stale failed load; it was caught by reading the diff before the
  commit. Second case, after the phone check, where paying back debt could add a bug.

## 2026-12-15: Sprint 3 release snapshot (Demo 3)

- **Observed.** Snapshot `sprint-3-local`: the release commit 2ad2f1e (tag `sprint-3`, the last merge into main
  before the Demo 3 freeze, 3 Dec 23:06), analysed with SonarQube Community Build 26.11 in Docker, the study
  scope and the server coverage of that commit (1,073 tests, all passing). 18,809 lines of code, 18 code smells
  (12 `S8786`, 2 `S6845`, 2 `S7773`, 1 `S6852`, 1 `S3516`), 263 min of debt, 0 bugs, 1 vulnerability, 0 hotspots,
  duplication 0.4%, server coverage 97.0%, cognitive complexity 1,739. Ratings: reliability A, security B,
  maintainability A.
- **Check.** The cloud history has no analysis between 30 Nov and 9 Dec, so the comparison is with the qa result
  recorded on 2 Dec in the team's `TD_strategy.md`: the same 18 code smells, 0 bugs, coverage 97%, duplication
  0.4%. The only difference is security: A in the cloud, B here.
- **Finding.** The difference is a second change of scope, like the one of 18 Nov. The vulnerability is
  `docker:S6471` (the image runs as root) in `demo/Dockerfile`, already counted in Sprint 2, locally and in the
  cloud. On 30 Nov the team left `demo/**` out of the cloud analysis (commit 2cdbd8b), so the cloud stopped
  counting it and shows the issue as fixed. The study scope was not changed, so Sprint 1 to Sprint 3 stay
  comparable: with the same scope the issue is still there. It is intentional: the demo image starts as root
  to prepare PostgreSQL, then `su-exec` gives each process to its own user. The security A of the cloud in
  Sprint 3 comes partly from no longer analysing the file, not from a fix.
- **Note.** A new local server does not know the issues accepted in the cloud, so the 18 smells accepted in
  Sprint 3 are counted as open here. This is the same as in Sprint 1 and Sprint 2, when no issue was accepted.

## 2026-12-15: Two bugs blocked qa for two days (team PR 302)

- **Observed.** The analysis of qa on 13 Dec (afb6328, the merge of the dev to qa batch, team PR 274) turned the
  quality gate red: reliability on new code C, A required. Two bugs came with the batch: `S6959`, a `reduce`
  without a start value (`server/src/domain/overdueHike.js:89`, story 24), and `S7727`, a function passed
  directly to `map` (`server/src/dto/hikes.js:94`, story 23). The SonarQube analysis of PR 274 had already
  failed on them, but the team gate is informational, so the batch was merged.
- **Decision.** Both fixed in one `fix/*` branch into qa, as the team strategy says for a batch already on qa:
  the `reduce` starts from `group[0]` (same result, ties included, and no error on an empty group), the `map`
  passes its two arguments explicitly. Both were harmless today (no group is empty, the function wants the
  index), but cost one line each. Merged on 15 Dec; the analysis of 26b0af8 turned the gate green again.
  Snapshot `sprint-4-after-bugs`: all ratings A, 0 open issues, 0 hotspots, coverage 97.5%, duplication 0.3%,
  20,301 lines of code.
- **Finding for the report.** The debt was visible, but late and without effect. SonarQube analyses only qa and
  the Pull Requests into it, so code written on dev is first checked at the batch, days after it was written;
  and since the gate does not block a merge, a red analysis still reached qa, which stayed red for about two
  days. Analysing the Pull Requests into dev, or making the gate block the dev to qa merge, would catch it where
  it is written.

## 2026-12-15: A rule change in the cloud on 9 Dec

- **Observed.** The refreshed cloud history marks the analysis of 9 Dec (43c5204) with "Changes in Sonar way core
  (js)": SonarQube Cloud updated its JavaScript rules that day.
- **Consequence.** A count before and after 9 Dec can change because of the rules, not the code. The local
  snapshots all use Community Build 26.11, so they are not affected; for the cloud numbers of Sprint 4 it is a
  threat to validity, to be named in the report.

## 2026-12-15: The promotion of Sprint 4 and the outdated E2E tests (team PR 309)

- **Observed.** The dev to qa batch (team PR 309) failed its E2E check: 55 of 339 tests, after 47 minutes. Not
  a timeout of the CI: the story 23 frontend (team PR 279, merged into dev on 13 Dec without a review) changed
  three things the old tests of MH-20, MH-21 and MH-22 still expected. Registering a hike became two steps
  (**Review hike**, then **Register hike** in "Check your hike"), the request now also sends the party, the
  Active hikes header became "N hikes · at least N people", and every staff card got a **Show party members**
  button. Each test waited 30 seconds for a button that no longer exists. The story 23 mockup had warned that
  the review step changes the MH-20 E2E tests, but no task was planned for it.
- **Decision.** Update the tests, not the app: the app follows the mockup. Three spec files changed (commit
  c7761a7 on the batch branch); run locally first (MH-20 and MH-22 passed, MH-21 needed a second fix for the
  extra button), then the E2E check of the batch passed in CI. The batch was merged into qa the same evening.
- **Result.** Snapshot `sprint-4-after-td` (ac829b9): quality gate passed, all ratings A, 0 bugs,
  0 vulnerabilities, coverage 97.6%, duplication 0.3%, 21,363 lines of code. `S3516` and `S6852` are closed
  (team PR 304). One new code smell came with the story 23 code: `S6848`, a non-native interactive element in
  `client/src/components/HikeReviewDialog/PartyEditor.jsx:25` (5 min).
- **Finding for the report.** Third case in one sprint of a problem written on dev and found only at the batch:
  the two bugs of team PR 302, the outdated E2E tests, and the new `S6848`. The cause is the same: the Pull
  Requests into dev get neither the SonarQube analysis nor the E2E tests, and a review is not required. The
  later a problem is found, the closer to the demo it is fixed.

## 2026-12-16: The last smell of Sprint 4 (team PR 310) and the final cloud result

- **Observed.** After the promotion, qa had one open issue: `S6848` in `PartyEditor.jsx:25`, a key handler on a
  `div` (Enter saves the party member being edited). The `div` is not interactive, so the rule asks to move the
  handler.
- **Decision.** Move the handler to the three text fields of the member, where the key is actually pressed. Same
  behaviour (Enter in a field saves the member instead of submitting the dialog), no `div` handler left. Lint,
  build and the 206 client tests pass. The same pull request updated the Sprint 4 result in the team's
  `TD_strategy.md`.
- **Result.** PR 310 went into dev on 15 Dec, and reached qa with the dev to qa batch of 16 Dec (team PR 314).
  Analysis of 16 Dec 16:54 (ce69b55): `S6848` fixed, quality gate passed, all ratings A, 0 bugs,
  0 vulnerabilities, 0 hotspots, 0 open code smells, 0 min of debt, coverage 97.6%, duplication 0.3%, 21,460
  lines of code. Snapshot `sprint-4-final`. The issues left are 5 accepted (3 `S8786`, 2 `S6845`) and 1 false
  positive (`S5145`), each with its reason in a SonarQube comment.
- **Note.** Only SonarQube's own branch, qa, is analysed: the promotion to main (team PR 315, the release of
  Demo 4) changes nothing in the cloud.

## 2026-12-29: Sprint 4 release snapshot (Demo 4)

- **Observed.** Snapshot `sprint-4-local`: the release commit ba9c311 (tag `sprint-4`, the last merge into main
  before the Demo 4 freeze, 16 Dec), analysed with a new SonarQube Community Build 26.11 in Docker (the same
  version as Sprints 1 to 3), the study scope and the server coverage of that commit (1,384 tests, all passing).
  21,475 lines of code, 0 bugs, 1 vulnerability, 5 code smells, 70 min of debt, 0 hotspots, duplication 0.3%,
  server coverage 97.6%, cognitive complexity 2,167. Ratings: reliability A, security B, maintainability A.
- **Check.** The 6 issues are exactly the decided ones: the 3 `S8786` and 2 `S6845` accepted in Sprint 4, and
  `docker:S6471` in `demo/Dockerfile` (see 15 Dec). The cloud result of the same code (`sprint-4-final`) has the
  same coverage and duplication, and 0 open issues because the accepted ones are hidden and `demo/**` is out of
  its scope.
- **Finding.** First release where the debt fell while the code grew: code +14%, debt -73% (263 to 70 min), debt
  per 1,000 lines from 14.0 to 3.3 min.
