# Quality evolution of the Mountain Hut platform

Integrazione project for Evoluzione e Qualità del Software (3 CFU, product improvement)

Hatim Roussi, Erasmus student at Politecnico di Torino, Software Engineering II, Team 16, academic year 2026/2027

Product: the Mountain Hut booking platform (QUOTA), https://github.com/SteAlve/SE2-project-team16-mountain-hut

Study repository (decisions log, data, scripts): https://github.com/ROVSSI/mountain-hut-quality-study

---

## 1. Goal

The product was built by a team of six in four sprints of two weeks (22 Oct to 18 Dec 2026). In the team I
was responsible for the quality management with SonarQube. This study:

1. measures the quality of the product at the end of every sprint, with the same rules and the same scope;
2. chooses the improvements with the highest priority and implements them in the team repository;
3. measures the effect of each improvement (before and after);
4. reports what the measures say, and where they do not tell the whole truth.

## 2. Method

**Two sources.**
- *SonarQube Cloud* analyses the `qa` branch of the team repository at every merge, from 16 Nov. Its history
  gives the before and after of each improvement.
- *SonarQube Community Build 26.11*, run locally in Docker, analyses the exact release commit of each sprint
  (the last merge into `main` before the demo). It is the only way to measure Sprint 1, which has no cloud
  analysis, and it keeps the four releases comparable (see the scope below).

**One scope.** Every local analysis uses the same file, `scripts/sonar-scope.properties`: the product code only,
without tests, documents, mockups, migrations, scripts, workflows and configuration files. So a change in a
metric comes from the code, not from what was analysed.

**Coverage.** Only the server tests produce coverage, as in the team pipeline. The client is left out of the
coverage metric instead of counting as 0%.

**Priority of the improvements.** Security first, then reliability, then maintainability: a vulnerability can
hurt the users, a bug gives a wrong result, a code smell only makes the code harder to change. The team
planned a fixed budget for it: 2 hours in Sprint 3 and 3 hours in Sprint 4 (YouTrack tasks MH-171 and MH-232).
One pull request per kind of debt, so the effect of each one can be measured on its own.

**Decisions log.** Every observation and decision is written in `log.md` when it happens, with the commit, the
pull request and the measure.

## 3. Evolution, release by release

Release commits, local analysis, same scope. Issues accepted by the team are counted as open here, because a
new local server does not know the decisions taken in the cloud.

| Sprint (demo) | Commit | Lines of code | Bugs | Vulnerabilities | Code smells | Debt (min) | Debt per 1,000 lines (min) | Duplication | Server coverage | Reliability | Security |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 (6 Nov) | 1493f97 | 7,505 | 3 | 1 | 5 | 82 | 10.9 | 0.0% | 96.9% | D | B |
| 2 (20 Nov) | 595796b | 12,749 | 7 | 2 | 9 | 162 | 12.7 | 0.2% | 97.3% | D | B |
| 3 (4 Dec) | 2ad2f1e | 18,809 | 0 | 1 | 18 | 263 | 14.0 | 0.4% | 97.0% | A | B |
| 4 (18 Dec) | ba9c311 | 21,475 | 0 | 1 | 5 | 70 | 3.3 | 0.3% | 97.6% | A | B |

What the cloud dashboard showed at the end of each sprint, on `qa`:

| End of | Bugs | Vulnerabilities | Open code smells | Debt (min) | Coverage | Duplication | Ratings (rel. / sec. / maint.) | Quality gate |
|---|---|---|---|---|---|---|---|---|
| Sprint 2 (23 Nov) | 7 | 3 | 9 | 162 | 97.3% | 0.2% | D / B / A | not recorded |
| Sprint 3 (2 Dec) | 0 | 0 | 0 | 0 | 97.0% | 0.4% | A / A / A | passed |
| Sprint 4 (16 Dec) | 0 | 0 | 0 | 0 | 97.6% | 0.3% | A / A / A | passed |

**Reading.**
- From Sprint 1 to Sprint 3 the debt grew faster than the code: the code grew 2.5 times, the debt 3.2 times,
  and the debt per 1,000 lines went from 10.9 to 14.0 minutes. The same few rules made most of the issues and
  came back in new code (sorts without a compare function, slow regular expressions, promises not handled):
  habits, not single mistakes.
- Sprint 4 is the first release where the debt fell while the code grew: 14% more code (18,809 to 21,475
  lines), 73% less debt (263 to 70 minutes), and the debt per 1,000 lines from 14.0 to 3.3 minutes. This is the
  effect of the Sprint 4 work of section 4.
- What is left in the Sprint 4 release is exactly what was decided: the 5 accepted smells of section 5
  (3 `S8786` at 20 minutes each, 2 `S6845` at 5 minutes each: the whole 70 minutes of debt) and the intentional
  `docker:S6471`. No issue in it is open without a decision.
- Coverage stayed between 96.9% and 97.6% in every sprint, and duplication under 0.5%. These two were never a
  problem.
- The local vulnerability of Sprint 3 and Sprint 4 is `docker:S6471`: the demo image starts as root (`demo/Dockerfile`). It is
  intentional (the image prepares PostgreSQL as root, then gives each process to its own user) and the cloud
  stopped counting it on 30 Nov (finding 1). It is the only reason for the security B of the local Sprint 3 and Sprint 4.
- The dashboard and the release table tell two different stories: 0 open smells in the cloud, 18 (Sprint 3) and
  5 (Sprint 4) in the local analysis. The difference is the smells the team accepted. Section 6 comes back to this.

## 4. Improvements made

I wrote and opened every pull request listed in this section (author ROVSSI in the team repository), as the
team member in charge of SonarQube and of the technical debt tasks. Each went through the normal flow of the team:
branch, pull request with the automatic checks, merge (216, 302, 304 and 310 were also approved by a teammate). The numbers are from the cloud analysis before and after the merge.

### Sprint 3

| What | Pull request | Before | After |
|---|---|---|---|
| **Security.** `S5689`: Express named itself in every answer (`X-Powered-By`), turned off. `S5145`: a name with a line break could forge a line in a log; line breaks are now refused at the input (400), with tests. | 195 | 3 vulnerabilities, security B | 1 vulnerability, security B (A once the last one was marked as a false positive) |
| **Reliability.** 5 sorts without a compare function (`S2871`) and 3 promises not handled (`S9383`). None gave a wrong result today (text keys, dates `YYYY-MM-DD`, promises that catch their own errors), but the intent was not written in the code: `localeCompare` and `void` make it explicit. | 216, 224 | 8 bugs, reliability D, gate failed | 0 bugs, reliability A, gate passed |

The last `S5145` was marked as a false positive (section 5). The 18 code smells were accepted by the team, to be
read again in Sprint 4.

### Sprint 4

| What | Pull request | Before | After |
|---|---|---|---|
| **Vulnerable dependencies.** `npm audit` found 6 vulnerable client packages (1 critical, 2 high, 3 moderate) that SonarQube did not report. Updated inside the ranges of `package.json`, no code change. | 251 | 6 advisories | 0 |
| **Slow regular expressions** (`S8786`, 12 accepted in Sprint 3). Measured with crafted texts of 40,000 characters: the email check took 6.3 s, the phone check 2.9 s. The server runs on one thread, so one request to sign up or log in would block every user for seconds. 9 rewritten so that each character can match in one way only; 3 accepted (section 5). | 256 | 6.3 s on one email | 1 ms |
| **Global `parseFloat` and `NaN`** (`S7773`, 1 open and 2 accepted): same functions, under `Number.` | 252 | 3 | 0 |
| **The blocker** (`S3516`, a handler returning `false` in both branches) and **the menu editor not tabbable** (`S6852`) | 304 | 2 | 0 |
| **Two bugs of a qa batch** (`S6959`, a `reduce` without a start value in the overdue hikers check; `S7727`, a function passed directly to `map`) | 302 | 2 bugs, gate failed for 2 days | 0, gate passed |
| **The last smell** (`S6848`, a key handler on a `div` in the party editor), moved to the fields | 310 | 1 | 0 |

Effort: 1h 50m spent of 2h planned in Sprint 3, 3h 10m of 3h in Sprint 4.

## 5. What was not fixed, and why

An issue was kept only when the risk does not exist in this product, or when the fix makes it worse. Each one
has its reason written as a comment in SonarQube.

| Issue | Where | Decision | Reason |
|---|---|---|---|
| `S8786` slow regular expression (2) | `server/src/config.js:88`, `server/src/domain/passwordReset.js:9` | accepted | They read `APP_URL`, set in the server configuration, never by a user. Nobody can send them a crafted text. |
| `S8786` slow regular expression | `server/src/domain/menu.js:27` | accepted | It runs after the 2,000 characters limit of the menu: a few milliseconds at worst. |
| `S6845` `tabIndex` on a non-interactive element (2) | `MenuCard.jsx:16`, `ReadMenuDialog.jsx:43` | accepted | The boxes are long menus that scroll. The `tabIndex` lets a keyboard user reach them and scroll them (WCAG 2.1.1). Following the rule would make long menus unreachable by keyboard. |
| `S5145` log injection | `server/src/mailer.js:15` | false positive | Line breaks are already refused at the input (`requireText`, error 400, tested). The taint analysis counts a value as safe only when the code changes it, not when a check throws. |

## 6. Findings

1. **A change of scope looks like a change of quality.** On 18 Nov the cloud lines of code fell from 27,337 to
   12,676 and the vulnerabilities from 24 to 2 in one day, while the code barely changed: the team had just
   excluded tests, documents and configuration from the analysis. On 30 Nov the exclusion of `demo/**` removed the
   last vulnerability from the cloud (`docker:S6471`, the demo image starts as root), while it is still in the
   code, on purpose: part of the security A of Sprint 3 comes from no longer analysing the file, not from a fix. Without a fixed scope these jumps would be read as improvements.

2. **The label of a rule is not the risk.** In Sprint 3 the 12 slow regular expressions were accepted as "code
   smells, maintainability already A". Read again in Sprint 4 with a measure, two of them were a denial of
   service open to anyone. The opposite also happened: `S6845`, if followed, would have harmed the users. Neither
   "always fix" nor "always accept" works; each issue needs its context (who sends the text, how long it can be,
   who uses the element).

3. **Accepted issues leave the dashboard.** From Sprint 3 on the cloud showed 0 open code smells while 18 were in
   the code. The metric alone hides them; they have to be listed from the decisions, and read again when time
   allows, as in Sprint 4.

4. **The tool is not the truth, in both directions.** `S5145` reported a problem already solved (false positive);
   and SonarQube reported 0 vulnerabilities while `npm audit` found 6 in the dependencies, because SonarQube
   analyses our code, not the packages we install. The team strategy had no dependency check.

5. **Paying back debt is a code change, and can add bugs.** Twice: a wrong condition in the new phone check made
   the server accept `abc` as a phone, and the first rewrite of the `S3516` handler would have logged a hiker out
   on a stale answer. All tests passed both times; both were caught by trying the inputs and reading the diff
   before the commit. Debt work needs the same review as a feature, and tests for the edge cases it touches.

6. **Problems are found late, where they are not written.** SonarQube analyses only `qa` and the pull requests
   into it, and its gate does not block a merge. In Sprint 4 this caused three cases: two bugs reached `qa` and
   kept the gate red for two days, 55 end-to-end tests broken by a feature were found only at the batch, and a
   new smell arrived with the same batch. Each was written days earlier on `dev`.

## 7. Recommendations for the team

- Analyse the pull requests into `dev` too, and make the quality gate block the `dev` to `qa` merge.
- Add `npm audit` (or another dependency check) to the pipeline.
- Read the accepted issues again at the start of each sprint, by their context, not their label.
- Give the edge cases of input validation their own tests (a phone without digits, an email with two dots).
- Keep the analysis scope in one versioned file and write down every change of it.

## 8. Threats to validity

- **Scope changes in the cloud** (18 Nov, 30 Nov): the cloud numbers before and after them are not comparable.
  The release table uses a fixed scope for this reason.
- **Sprint 1 was rebuilt locally.** The local and cloud results of Sprint 2 match (same smells, bugs, debt,
  duplication, coverage), except one vulnerability: taint analysis (`S5145`) exists only in the cloud edition.
- **Rule changes.** SonarQube Cloud updated its JavaScript rules on 9 Dec; cloud counts before and after that day
  can differ because of the rules. The local analyses all use the same version (26.11).
- **The client is out of the coverage metric**, so 97% describes the server only.
- **Accepted issues** are open in the local analyses and hidden in the cloud, so the two tables of section 3
  must be read separately.
- **One product, one team, eight weeks**: the findings describe this case, they are not general laws.

## 9. Repository

| Path | Content |
|---|---|
| `log.md` | The decisions log, in time order |
| `data/sprints.csv` | The release table of section 3 |
| `data/snapshots/` | Every snapshot: metrics, open issues, hotspots |
| `data/cloud-history.json` | The cloud analyses of `qa` |
| `scripts/` | The scripts that read the analyses, and the analysis scope |
| `README.md` | How to reproduce a local snapshot |
