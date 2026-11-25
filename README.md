# Quality evolution of the Mountain Hut platform

Integrazione project for Evoluzione e Qualità del Software (3 CFU, product improvement).
Author: Hatim Roussi. Product: the Mountain Hut booking platform built by Team 16 in Software Engineering II
at Politecnico di Torino (https://github.com/SteAlve/SE2-project-team16-mountain-hut).

The study tracks the quality of the product sprint by sprint with SonarQube, picks the improvements with the
highest priority, implements them in the team repository and measures the effect.

## Contents

| Path | What it is |
|---|---|
| `log.md` | Decisions log: what was observed, what was decided and why, in time order |
| `data/sprints.csv` | One row per sprint snapshot: the main metrics |
| `data/snapshots/*.json` | Full snapshots: metrics, open issues and hotspots |
| `data/cloud-history.json` | Every SonarQube Cloud analysis of the qa branch |
| `scripts/fetch-cloud.mjs` | Reads the SonarQube Cloud project (public, no token) |
| `scripts/fetch-local.mjs` | Reads a local SonarQube analysis |
| `scripts/sonar-scope.properties` | The analysis scope used for every local analysis |
| `report/` | The final report (at the end of the course) |

## Method

- **Sources.** SonarQube Cloud analyses the qa branch of the team repository on every merge (from 16 Nov 2026).
  Snapshots before that date, and snapshots that need the same scope as the others, come from a local
  SonarQube Community Build run on the exact commit.
- **Snapshot points.** The release commit of each sprint (Demo 1 to Demo 4), and the commits before and after
  each improvement.
- **Same scope everywhere.** Every local analysis uses `scripts/sonar-scope.properties`, so a change in a metric
  comes from the code and not from what was analysed.
- **Coverage.** Only the server tests produce coverage, as in the team pipeline; the client is out of the
  coverage metric (a known gap, see `log.md`).

## Reproduce a local snapshot

1. Export the commit: `git archive <rev> | tar -x -C work/<name>` (from the team repository).
2. Run the server tests with lcov coverage, and make the lcov paths start with `server/`.
3. Copy `scripts/sonar-scope.properties` into it as `sonar-project.properties` and run `sonar-scanner-cli`
   against the local SonarQube.
4. `node scripts/fetch-local.mjs <projectKey> <name> <rev>`.
